import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_radii.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_button.dart';
import 'widgets/auth_chrome.dart';

/// UI-only onboarding before login. Does not touch [AuthBloc].
class WelcomePage extends StatefulWidget {
  const WelcomePage({super.key, required this.onFinished});

  final VoidCallback onFinished;

  @override
  State<WelcomePage> createState() => _WelcomePageState();
}

class _WelcomePageState extends State<WelcomePage> {
  final _controller = PageController();
  int _index = 0;

  static const _slides = <_Slide>[
    _Slide(
      eyebrow: 'WELCOME TO CAPTAIN TRUCK',
      title: 'Moving goods just got easier.',
      body:
          'Book the right verified truck and get a clear AI-assisted estimate in a few taps.',
      chips: ['Verified drivers', 'Upfront estimates'],
    ),
    _Slide(
      eyebrow: 'PAY YOUR WAY',
      title: 'Secure checkout, less waiting.',
      body:
          'Pay online with Stripe or choose cash at pickup, then follow every trip milestone.',
      chips: ['Stripe Test Mode', 'Cash on pickup', 'Live trip chat'],
    ),
  ];

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _next() {
    if (_index >= _slides.length - 1) {
      widget.onFinished();
      return;
    }
    _controller.nextPage(
      duration: const Duration(milliseconds: 280),
      curve: Curves.easeOutCubic,
    );
  }

  @override
  Widget build(BuildContext context) {
    final last = _index >= _slides.length - 1;

    return Scaffold(
      body: Stack(
        fit: StackFit.expand,
        children: [
          const AuthBackdrop(),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      const Expanded(child: AuthBrandMark(compact: true)),
                      TextButton(
                        onPressed: widget.onFinished,
                        child: const Text(
                          'Skip',
                          style: TextStyle(color: AppColors.white),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.lg),
                  Expanded(
                    child: PageView.builder(
                      controller: _controller,
                      itemCount: _slides.length,
                      onPageChanged: (i) => setState(() => _index = i),
                      itemBuilder: (context, i) {
                        final slide = _slides[i];
                        return _WelcomeCard(slide: slide);
                      },
                    ),
                  ),
                  const SizedBox(height: AppSpacing.lg),
                  Row(
                    children: [
                      for (var i = 0; i < _slides.length; i++)
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          margin: const EdgeInsets.only(right: 6),
                          height: 6,
                          width: i == _index ? 28 : 8,
                          decoration: BoxDecoration(
                            color: i == _index
                                ? AppColors.orange
                                : AppColors.white.withValues(alpha: 0.28),
                            borderRadius: AppRadii.pillAll,
                          ),
                        ),
                      const Spacer(),
                      SizedBox(
                        width: 148,
                        child: AppButton(
                          label: last ? 'Get started' : 'Next',
                          onPressed: _next,
                          expanded: true,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Slide {
  const _Slide({
    required this.eyebrow,
    required this.title,
    required this.body,
    required this.chips,
  });

  final String eyebrow;
  final String title;
  final String body;
  final List<String> chips;
}

class _WelcomeCard extends StatelessWidget {
  const _WelcomeCard({required this.slide});

  final _Slide slide;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.xl),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: AppRadii.sheetAll,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            slide.eyebrow,
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: AppColors.orange,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.6,
                ),
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            slide.title,
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                  color: AppColors.ink,
                  height: 1.15,
                ),
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            slide.body,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppColors.muted,
                  height: 1.45,
                ),
          ),
          const SizedBox(height: AppSpacing.lg),
          Wrap(
            spacing: AppSpacing.xs,
            runSpacing: AppSpacing.xs,
            children: [
              for (final chip in slide.chips)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.sm,
                    vertical: AppSpacing.xs,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.canvas,
                    borderRadius: AppRadii.pillAll,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.check_circle,
                        size: 16,
                        color: AppColors.green,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        chip,
                        style: Theme.of(context).textTheme.labelMedium?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
          const Spacer(),
          Center(
            child: Container(
              width: 88,
              height: 88,
              decoration: BoxDecoration(
                color: AppColors.navy,
                borderRadius: BorderRadius.circular(AppRadii.lg),
              ),
              child: const Icon(
                Icons.local_shipping_rounded,
                color: AppColors.white,
                size: 40,
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.md),
        ],
      ),
    );
  }
}
