// The band under the collapsed app bar, the only part of the bar that rows ever scroll beneath. It
// sits between the list and the bar, which takes no touches itself:
//
// - React Native's and Gesture Handler's hit tests stop at it, so a tap or a swipe on the bar never
//   reaches the row beneath. Gesture Handler treats a view with no handlers as a target only when it
//   has a background, so the band has a transparent one.
// - Android's own dispatch passes through it, so a drag that starts on the bar scrolls the list.
//
// Below the collapsed height the bar only ever covers the list's top padding, so touches there go
// straight to the list.

package com.aitorct.markets.largeappbar

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.view.MotionEvent
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

@SuppressLint("ViewConstructor")
class TouchBandView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  init {
    background = ColorDrawable(Color.TRANSPARENT)
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  @SuppressLint("ClickableViewAccessibility")
  override fun dispatchTouchEvent(event: MotionEvent): Boolean = false
}
