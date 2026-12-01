import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radii.dart';
import '../theme/app_spacing.dart';

enum AppBadgeTone { orange, green, blue, amber, navy, muted }

/// Soft status / label chip from the Figma badge set.
class AppBadge extends StatelessWidget {
  const AppBadge({
    super.key,
    required this.label,
    this.tone = AppBadgeTone.orange,
  });

  final String label;
  final AppBadgeTone tone;

  @override
  Widget build(BuildContext context) {
    final (bg, fg) = switch (tone) {
      AppBadgeTone.orange => (AppColors.orangeSoft, AppColors.orangeDeep),
      AppBadgeTone.green => (AppColors.greenSoft, AppColors.green),
      AppBadgeTone.blue => (AppColors.blueSoft, AppColors.blue),
      AppBadgeTone.amber => (AppColors.amberSoft, AppColors.amber),
      AppBadgeTone.navy => (AppColors.navy2, AppColors.white),
      AppBadgeTone.muted => (AppColors.canvas, AppColors.muted),
    };

    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: AppSpacing.xxs,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: AppRadii.pillAll,
      ),
      child: Text(
        label,
        style: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: fg,
              fontWeight: FontWeight.w600,
            ),
      ),
    );
  }
}
