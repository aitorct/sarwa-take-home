@file:OptIn(ExperimentalMaterial3Api::class, ExperimentalMaterial3ExpressiveApi::class)

// The large flexible top app bar, following a React Native scroll view:
//
// - The list's content starts at the bar's expanded height, so while the bar collapses its bottom
//   edge stays on the content's top: the bar's height offset is the list's scroll position, set from
//   a native scroll listener, so no JavaScript runs per frame. A pinned scroll behavior carries the
//   state, so the bar can't be dragged on its own.
// - When the list comes to rest with the bar part-way, the bar scrolls the list to the nearer end on
//   the motion scheme's snap spring, as Material's own settle would; a touch stops it.
// - The bar measures its natural height, which grows with the title at large font sizes, and reports
//   its expanded and collapsed heights, so the list's inset and the touch band follow the real bar.
// - Every color and both title styles come from the theme through props, since Material's defaults
//   are dynamic color and weight 400; the title is a heading for screen readers.

package com.aitorct.markets.largeappbar

import android.graphics.Color
import android.view.View
import android.provider.Settings
import android.view.Choreographer
import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.AnimationVector1D
import androidx.compose.animation.core.TargetBasedAnimation
import androidx.compose.animation.core.VectorConverter
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.LargeFlexibleTopAppBar
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.TopAppBarScrollBehavior
import androidx.compose.material3.TopAppBarState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.facebook.react.bridge.ReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.events.Event
import com.facebook.react.uimanager.events.EventDispatcher
import com.facebook.react.uimanager.events.EventDispatcherListener
import com.facebook.react.uimanager.events.TouchEvent
import com.facebook.react.uimanager.events.TouchEventType
import com.facebook.react.views.scroll.ReactScrollViewHelper
import com.facebook.react.views.scroll.ScrollEventType
import com.facebook.react.views.swiperefresh.ReactSwipeRefreshLayout
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.ColorCompat
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.views.ComposeProps
import expo.modules.kotlin.views.OptimizedComposeProps
import kotlin.math.roundToInt

@OptimizedRecord
data class TitleStyle(
  @Field val fontSize: Float = 0f,
  @Field val lineHeight: Float = 0f,
  @Field val fontWeight: Int = 400
) : Record

@OptimizedRecord
data class HeightsEvent(
  @Field val expanded: Double = 0.0,
  @Field val collapsed: Double = 0.0
) : Record

@OptimizedComposeProps
data class LargeAppBarProps(
  val title: String = "",
  /** The React tag of the scroll view the bar follows. */
  val scrollViewTag: Int? = null,
  /** The status bar's height in dp, which the bar draws behind. */
  val statusBarInset: Float = 0f,
  val containerColor: Color? = null,
  val scrolledContainerColor: Color? = null,
  val titleColor: Color? = null,
  val largeTitle: TitleStyle = TitleStyle(),
  val smallTitle: TitleStyle = TitleStyle()
) : ComposeProps

private val Color?.compose: androidx.compose.ui.graphics.Color
  get() = this?.let {
    androidx.compose.ui.graphics.Color(
      ColorCompat.red(it),
      ColorCompat.green(it),
      ColorCompat.blue(it),
      ColorCompat.alpha(it)
    )
  } ?: androidx.compose.ui.graphics.Color.Unspecified

/**
 * A finite bound for measuring the bar's natural height, since with an infinite one it never
 * collapses. Compose's constraints hold up to 2^15 px of height beside a phone's width.
 */
private const val MEASURE_BOUND = 1 shl 14

/** Frames the list must hold still before the bar settles, after a fling. */
private const val STILL_FRAMES = 2

/** How many frames to wait for the scroll view to mount before giving up. */
private const val RESOLVE_FRAMES = 60

private class Heights(val expandedPx: Int, val collapsedPx: Int)

/** Carries the bar's state; pinned, so the bar itself never takes a drag. */
private class FollowingScrollBehavior(
  override val state: TopAppBarState,
  override val snapAnimationSpec: AnimationSpec<Float>
) : TopAppBarScrollBehavior {
  override val isPinned = true
  override val flingAnimationSpec = null
  override val nestedScrollConnection = object : NestedScrollConnection {}
}

@Composable
internal fun LargeAppBarContent(
  props: LargeAppBarProps,
  appContext: AppContext,
  onHeightsChange: (HeightsEvent) -> Unit
) {
  val state = remember { TopAppBarState(-Float.MAX_VALUE, 0f, 0f) }
  val snapSpec = MaterialTheme.motionScheme.defaultEffectsSpec<Float>()
  val scrollBehavior = remember(state, snapSpec) { FollowingScrollBehavior(state, snapSpec) }
  var heights by remember { mutableStateOf<Heights?>(null) }

  val scrollView = rememberScrollView(appContext, props.scrollViewTag)
  if (scrollView != null) {
    FollowScrollView(scrollView, state, snapSpec, appContext, heights)
  } else {
    // With no list, as while a render error replaces the screen, the bar stays expanded.
    LaunchedEffect(Unit) { state.heightOffset = 0f }
  }

  val density = LocalDensity.current
  val hostView = LocalView.current
  val reportHeights by rememberUpdatedState(onHeightsChange)
  val reported = remember { arrayOfNulls<Heights>(1) }
  val onMeasured: (Heights) -> Unit = onMeasured@{ measured ->
    val last = reported[0]
    if (last?.expandedPx == measured.expandedPx && last.collapsedPx == measured.collapsedPx) {
      return@onMeasured
    }
    reported[0] = measured
    // Measured during layout, so the state and the event wait until it's done.
    hostView.post {
      heights = measured
      with(density) {
        reportHeights(
          HeightsEvent(
            expanded = measured.expandedPx.toDp().value.toDouble(),
            collapsed = measured.collapsedPx.toDp().value.toDouble()
          )
        )
      }
    }
  }
  val typography = MaterialTheme.typography.copy(
    displaySmall = MaterialTheme.typography.displaySmall.with(props.largeTitle),
    titleLarge = MaterialTheme.typography.titleLarge.with(props.smallTitle)
  )
  val title = props.title
  val titleColor = props.titleColor.compose
  val largeFontSize = props.largeTitle.fontSize.sp

  // Reattached after a screen pushed over it, the bar's title layers would keep the opacity they
  // had when it was covered: Compose stops observing layer blocks while detached, and the bar's
  // state changes only through scrolling. A new key rebuilds them from the current state.
  val attachments = rememberAttachments(hostView)

  MaterialTheme(typography = typography) {
    NaturalHeight(state, onMeasured) {
      key(attachments) {
      LargeFlexibleTopAppBar(
        title = {
          // Material composes the title in both rows, each with its own style. The large one may
          // wrap at the largest font sizes; the small one keeps one line.
          val large = LocalTextStyle.current.fontSize == largeFontSize
          Text(
            text = title,
            modifier = Modifier.semantics { heading() },
            maxLines = if (large) 2 else 1,
            overflow = TextOverflow.Ellipsis
          )
        },
        windowInsets = WindowInsets(top = props.statusBarInset.dp),
        colors = TopAppBarDefaults.topAppBarColors(
          containerColor = props.containerColor.compose,
          scrolledContainerColor = props.scrolledContainerColor.compose,
          navigationIconContentColor = titleColor,
          titleContentColor = titleColor,
          actionIconContentColor = titleColor,
          subtitleContentColor = titleColor
        ),
        scrollBehavior = scrollBehavior
      )
      }
    }
  }
}

/** Counts the times this view has been attached to a window. */
@Composable
private fun rememberAttachments(view: View): Int {
  var attachments by remember { mutableIntStateOf(0) }
  DisposableEffect(view) {
    val listener = object : View.OnAttachStateChangeListener {
      override fun onViewAttachedToWindow(v: View) {
        attachments++
      }

      override fun onViewDetachedFromWindow(v: View) = Unit
    }
    view.addOnAttachStateChangeListener(listener)
    onDispose { view.removeOnAttachStateChangeListener(listener) }
  }
  return attachments
}

private fun TextStyle.with(style: TitleStyle) = copy(
  fontSize = style.fontSize.sp,
  lineHeight = style.lineHeight.sp,
  fontWeight = FontWeight(style.fontWeight)
)

/**
 * Measures the bar against a finite bound rather than the host's height, so its natural expanded
 * height shows, and reports it with the collapsed height. Material sets the state's offset limit
 * while the bar measures, so both are known once it has.
 */
@Composable
private fun NaturalHeight(
  state: TopAppBarState,
  onMeasured: (Heights) -> Unit,
  content: @Composable () -> Unit
) {
  Layout(content) { measurables, constraints ->
    val placeable = measurables.first().measure(
      constraints.copy(minHeight = 0, maxHeight = MEASURE_BOUND)
    )
    val limit = state.heightOffsetLimit
    if (limit != -Float.MAX_VALUE) {
      val expanded = placeable.height - state.heightOffset.roundToInt()
      onMeasured(Heights(expanded, expanded + limit.roundToInt()))
    }
    // Fills the host, which is the bar's expanded height, with the bar at its top: a smaller
    // layout would be centered in the host as the bar collapses.
    val height = if (constraints.hasBoundedHeight) constraints.maxHeight else placeable.height
    layout(placeable.width, height) { placeable.place(0, 0) }
  }
}

/** The scroll view with this React tag, once it has mounted. */
@Composable
private fun rememberScrollView(appContext: AppContext, tag: Int?): View? {
  val view by produceState<View?>(null, tag) {
    value = null
    if (tag == null) return@produceState
    // The scroll view and the bar can mount in the same transaction, in either order.
    repeat(RESOLVE_FRAMES) {
      val found = resolveView(appContext, tag)
      if (found != null) {
        value = found
        return@produceState
      }
      withFrameNanos {}
    }
  }
  return view
}

private fun resolveView(appContext: AppContext, tag: Int): View? {
  val reactContext = appContext.reactContext as? ReactContext ?: return null
  return try {
    UIManagerHelper.getUIManagerForReactTag(reactContext, tag)?.resolveView(tag)
  } catch (_: Exception) {
    null
  }
}

@Composable
private fun FollowScrollView(
  scrollView: View,
  state: TopAppBarState,
  snapSpec: AnimationSpec<Float>,
  appContext: AppContext,
  heights: Heights?
) {
  val currentSnapSpec by rememberUpdatedState(snapSpec)
  val link = remember(scrollView) {
    ScrollLink(scrollView, state, { currentSnapSpec }, appContext.reactContext as? ReactContext)
  }
  DisposableEffect(link) {
    link.start()
    onDispose { link.stop() }
  }
  // A new limit, as at a new font scale, places the bar again from where the list is.
  LaunchedEffect(link, heights) { link.follow(scrollView.scrollY) }
}

private class ScrollLink(
  private val scrollView: View,
  private val state: TopAppBarState,
  private val snapSpec: () -> AnimationSpec<Float>,
  reactContext: ReactContext?
) : ReactScrollViewHelper.ScrollListener, EventDispatcherListener {
  private val eventDispatcher: EventDispatcher? =
    reactContext?.let { UIManagerHelper.getEventDispatcherForReactTag(it, scrollView.id) }
  private val choreographer = Choreographer.getInstance()
  private var dragging = false
  private var touching = false
  private var settle: Choreographer.FrameCallback? = null

  fun start() {
    follow(scrollView.scrollY)
    scrollView.setOnScrollChangeListener { _, _, y, _, _ -> follow(y) }
    ReactScrollViewHelper.addScrollListener(this)
    eventDispatcher?.addListener(this)
    setRefreshSpinnerTouchable(false)
  }

  fun stop() {
    cancelSettle()
    scrollView.setOnScrollChangeListener(null)
    ReactScrollViewHelper.removeScrollListener(this)
    eventDispatcher?.removeListener(this)
    setRefreshSpinnerTouchable(true)
  }

  /**
   * The refresh control's spinner rests hidden just above where it appears, the bar's expanded
   * edge, so once the bar collapses it sits over the list. React Native's hit test doesn't skip
   * hidden views, so a tap on a row there would reach the refresh control instead; a disabled view
   * is skipped. Android's own dispatch and Gesture Handler already skip hidden views.
   */
  private fun setRefreshSpinnerTouchable(touchable: Boolean) {
    val refresh = scrollView.parent as? ReactSwipeRefreshLayout ?: return
    for (index in 0 until refresh.childCount) {
      val child = refresh.getChildAt(index)
      if (child !== scrollView) child.isEnabled = touchable
    }
  }

  /** Collapses the bar by the distance scrolled, up to its limit. */
  fun follow(scrollY: Int) {
    val limit = state.heightOffsetLimit
    val offset = -scrollY.toFloat()
    state.heightOffset = if (limit == -Float.MAX_VALUE) offset else offset.coerceIn(limit, 0f)
    // Fling positions are set while the list draws, after Compose's frame has run, so the change
    // reaches the bar before it draws in the same frame rather than in the next one.
    Snapshot.sendApplyNotifications()
  }

  override fun onScroll(
    scrollView: android.view.ViewGroup?,
    scrollEventType: ScrollEventType?,
    xVelocity: Float,
    yVelocity: Float
  ) {
    if (scrollView !== this.scrollView) return
    when (scrollEventType) {
      ScrollEventType.BEGIN_DRAG -> {
        dragging = true
        cancelSettle()
      }
      ScrollEventType.END_DRAG -> {
        dragging = false
        settleAtRest()
      }
      else -> Unit
    }
  }

  override fun onLayout(scrollView: android.view.ViewGroup?) = Unit

  // Touches anywhere on the screen reach JavaScript through this dispatcher: a touch stops a
  // settle, and one that ends without dragging lets the bar settle again.
  override fun onEventDispatch(event: Event<*>) {
    if (event !is TouchEvent) return
    when (event.getTouchEventType()) {
      TouchEventType.START -> {
        touching = true
        cancelSettle()
      }
      TouchEventType.END, TouchEventType.CANCEL -> {
        touching = false
        if (!dragging) settleAtRest()
      }
      else -> Unit
    }
  }

  private fun cancelSettle() {
    settle?.let(choreographer::removeFrameCallback)
    settle = null
  }

  /**
   * Waits for the list to come to rest, then scrolls it to the bar's nearer end. Frames come from
   * the Choreographer, as the list's own fling does, and the spring is sampled from its spec, so a
   * step lands on every frame.
   */
  private fun settleAtRest() {
    cancelSettle()
    val callback = object : Choreographer.FrameCallback {
      private var last = scrollView.scrollY
      private var frames = 0
      private var still = 0
      private var animation: TargetBasedAnimation<Float, AnimationVector1D>? = null
      private var startNanos = 0L
      private var scale = 1f
      private var expected = 0

      override fun doFrame(frameTimeNanos: Long) {
        val running = animation
        if (running == null) {
          start(frameTimeNanos)
          return
        }
        // Anything else moving the list, such as a fling that hadn't ended, takes over.
        if (scrollView.scrollY != expected) return finish()
        val playNanos = ((frameTimeNanos - startNanos) / scale).toLong()
        expected = running.getValueFromNanos(playNanos).roundToInt()
        scrollView.scrollTo(0, expected)
        if (running.isFinishedFromNanos(playNanos)) finish() else next()
      }

      private fun start(frameTimeNanos: Long) {
        val y = scrollView.scrollY
        frames++
        still = if (y == last) still + 1 else 0
        last = y
        // A release with no fling leaves the list where it is on the next frame; a fling moves it
        // until it holds still.
        if (!(frames == 1 && still == 1) && still < STILL_FRAMES) return next()
        if (touching || dragging) return finish()
        val range = -state.heightOffsetLimit
        val from = y.toFloat()
        if (range <= 0f || range == Float.MAX_VALUE || from <= 0f || from >= range) return finish()
        val to = if (from < range / 2) 0f else range
        // Remove animations sets the scale to 0, and the settle lands at once, as Compose's would.
        scale = animatorDurationScale()
        if (scale == 0f) {
          scrollView.scrollTo(0, to.roundToInt())
          return finish()
        }
        animation = TargetBasedAnimation(snapSpec(), Float.VectorConverter, from, to)
        startNanos = frameTimeNanos
        expected = y
        next()
      }

      private fun next() = choreographer.postFrameCallback(this)

      private fun finish() {
        if (settle === this) settle = null
      }
    }
    settle = callback
    choreographer.postFrameCallback(callback)
  }

  private fun animatorDurationScale(): Float =
    Settings.Global.getFloat(
      scrollView.context.contentResolver,
      Settings.Global.ANIMATOR_DURATION_SCALE,
      1f
    )
}
