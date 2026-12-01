import 'package:flutter/material.dart';

import '../theme/app_colors.dart';

/// Toast for Figma UI affordances that are not wired to real features yet.
void showComingSoon(BuildContext context, [String feature = 'This feature']) {
  final messenger = ScaffoldMessenger.of(context);
  messenger.hideCurrentSnackBar();
  messenger.showSnackBar(
    SnackBar(
      behavior: SnackBarBehavior.floating,
      backgroundColor: AppColors.navy,
      content: Text(
        '$feature — coming soon',
        style: const TextStyle(color: AppColors.white),
      ),
    ),
  );
}
