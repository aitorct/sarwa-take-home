// Material 3 Expressive's large flexible top app bar for Stocks and the Watchlist, which neither
// React Native Screens nor Expo UI 58 exposes, and the touch band that sits under its collapsed
// height. Rendered by ui/native/LargeAppBar: the bar inside an Expo UI Host, the band beside it.
// Reference: https://developer.android.com/develop/ui/compose/components/app-bars

package com.aitorct.markets.largeappbar

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class LargeAppBarModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LargeAppBar")

    View<LargeAppBarProps>("LargeAppBarView") {
      val onHeightsChange by Event<HeightsEvent>()

      Content { props ->
        LargeAppBarContent(props, appContext) { heights -> onHeightsChange(heights) }
      }
    }

    View(TouchBandView::class) {}
  }
}
