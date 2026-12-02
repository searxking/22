package com.example.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val DarkColorScheme = darkColorScheme(
  primary = SearxCyan,
  onPrimary = Color.White,
  primaryContainer = Color(0xFF0E4A5C),
  onPrimaryContainer = Color(0xFFCFFAFE),
  secondary = SearxMutedLight,
  onSecondary = SearxBgDark,
  secondaryContainer = SearxSurfaceVariantDark,
  onSecondaryContainer = SearxTextLight,
  background = SearxBgDark,
  onBackground = SearxTextLight,
  surface = SearxSurfaceDark,
  onSurface = SearxTextLight,
  surfaceVariant = SearxSurfaceVariantDark,
  onSurfaceVariant = SearxMutedLight,
  outline = Color(0xFF334155),
)

private val LightColorScheme = lightColorScheme(
  primary = SearxCyanDark,
  onPrimary = Color.White,
  primaryContainer = Color(0xFFCFFAFE),
  onPrimaryContainer = Color(0xFF083344),
  secondary = SearxMutedDark,
  onSecondary = Color.White,
  secondaryContainer = SearxSurfaceVariantLight,
  onSecondaryContainer = SearxTextDark,
  background = SearxBgLight,
  onBackground = SearxTextDark,
  surface = SearxSurfaceLight,
  onSurface = SearxTextDark,
  surfaceVariant = SearxSurfaceVariantLight,
  onSurfaceVariant = SearxMutedDark,
  outline = Color(0xFFCBD5E1),
)

@Composable
fun SearxTheme(
  darkTheme: Boolean = isSystemInDarkTheme(),
  content: @Composable () -> Unit,
) {
  val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
  MaterialTheme(
    colorScheme = colorScheme,
    typography = Typography,
    content = content,
  )
}
