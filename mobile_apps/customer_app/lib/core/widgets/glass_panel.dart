import 'package:flutter/material.dart';
import 'package:liquid_glass_renderer/liquid_glass_renderer.dart';

import '../theme/app_colors.dart';
import '../theme/app_radii.dart';
import '../theme/app_spacing.dart';

/// When to prefer liquid glass vs a solid card (see CUSTOMER_UI_PHASE_PLAN).
enum GlassVariant {
  /// Auth / hero panels over gradients.
  panel,

  /// Compact chips / small floating chrome.
  compact,

  /// Bottom sheets and bars over maps.
  sheet,
}

/// Shared liquid-glass surface used where glass beats a solid card.
class GlassPanel extends StatelessWidget {
  const GlassPanel({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(AppSpacing.lg),
    this.borderRadius = AppRadii.sheet,
    this.width,
    this.variant = GlassVariant.panel,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double borderRadius;
  final double? width;
  final GlassVariant variant;

  LiquidGlassSettings get _settings => switch (variant) {
        GlassVariant.panel => LiquidGlassSettings(
            thickness: 18,
            blur: 8,
            glassColor: AppColors.white.withValues(alpha: 0.18),
            lightIntensity: 0.7,
          ),
        GlassVariant.compact => LiquidGlassSettings(
            thickness: 12,
            blur: 6,
            glassColor: AppColors.white.withValues(alpha: 0.22),
            lightIntensity: 0.65,
          ),
        GlassVariant.sheet => LiquidGlassSettings(
            thickness: 22,
            blur: 12,
            glassColor: AppColors.white.withValues(alpha: 0.28),
            lightIntensity: 0.75,
          ),
      };

  @override
  Widget build(BuildContext context) {
    return LiquidGlassLayer(
      settings: _settings,
      child: LiquidGlass(
        shape: LiquidRoundedSuperellipse(borderRadius: borderRadius),
        child: SizedBox(
          width: width,
          child: Padding(padding: padding, child: child),
        ),
      ),
    );
  }
}
