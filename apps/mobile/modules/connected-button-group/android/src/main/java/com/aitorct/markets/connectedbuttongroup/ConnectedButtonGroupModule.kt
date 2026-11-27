@file:OptIn(ExperimentalMaterial3ExpressiveApi::class)

// Material 3's connected button group for single selection, which Expo UI 58 doesn't expose: its
// ToggleButton takes no shapes. The buttons use ButtonGroupDefaults' connected shapes, so Material
// morphs them on press and on selection. Rendered inside an Expo UI Host by ui/native/RangeSelector.
// Reference: https://developer.android.com/develop/ui/compose/components/button-group

package com.aitorct.markets.connectedbuttongroup

import android.graphics.Color
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.ButtonGroupDefaults
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Text
import androidx.compose.material3.ToggleButton
import androidx.compose.material3.ToggleButtonDefaults
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.ColorCompat
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.views.ComposeProps
import expo.modules.kotlin.views.OptimizedComposeProps

@OptimizedRecord
data class Segment(
  @Field val key: String = "",
  @Field val label: String = "",
  @Field val spokenLabel: String = ""
) : Record

@OptimizedRecord
data class SelectEvent(
  @Field val key: String = ""
) : Record

@OptimizedComposeProps
data class ConnectedButtonGroupProps(
  val segments: List<Segment> = emptyList(),
  val selectedKey: String = "",
  val groupLabel: String = "",
  val containerColor: Color? = null,
  val contentColor: Color? = null,
  val checkedContainerColor: Color? = null,
  val checkedContentColor: Color? = null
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

class ConnectedButtonGroupModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ConnectedButtonGroup")

    View<ConnectedButtonGroupProps>("ConnectedButtonGroupView") {
      val onSegmentSelect by Event<SelectEvent>()

      Content { props ->
        val colors = ToggleButtonDefaults.colors(
          containerColor = props.containerColor.compose,
          contentColor = props.contentColor.compose,
          checkedContainerColor = props.checkedContainerColor.compose,
          checkedContentColor = props.checkedContentColor.compose
        )
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .selectableGroup()
            .semantics { contentDescription = props.groupLabel },
          horizontalArrangement = Arrangement.spacedBy(ButtonGroupDefaults.ConnectedSpaceBetween)
        ) {
          val lastIndex = props.segments.lastIndex
          props.segments.forEachIndexed { index, segment ->
            ToggleButton(
              checked = segment.key == props.selectedKey,
              // JavaScript commits the change, and ignores a tap on the selected button.
              onCheckedChange = { onSegmentSelect(SelectEvent(segment.key)) },
              modifier = Modifier
                .weight(1f)
                .semantics {
                  role = Role.RadioButton
                  contentDescription = segment.spokenLabel
                },
              shapes = when (index) {
                0 -> ButtonGroupDefaults.connectedLeadingButtonShapes()
                lastIndex -> ButtonGroupDefaults.connectedTrailingButtonShapes()
                else -> ButtonGroupDefaults.connectedMiddleButtonShapes()
              },
              colors = colors,
              // Six buttons share the width, so the labels keep the room Material's padding takes.
              contentPadding = PaddingValues(horizontal = 4.dp, vertical = 8.dp)
            ) {
              // Screen readers read the spoken label set on the button, never the abbreviation.
              Text(text = segment.label, maxLines = 1, softWrap = false, modifier = Modifier.clearAndSetSemantics {})
            }
          }
        }
      }
    }
  }
}
