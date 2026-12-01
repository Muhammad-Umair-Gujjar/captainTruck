import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';
import '../../chat/presentation/my_chats_page.dart';
import '../../dispatches/data/dispatches_repository.dart';
import '../../dispatches/presentation/bloc/my_requests_bloc.dart';
import '../../dispatches/presentation/my_requests_page.dart';
import '../../profile/data/profile_repository.dart';
import '../../profile/presentation/bloc/profile_bloc.dart';
import '../../profile/presentation/profile_page.dart';
import 'home_page.dart';

/// Authenticated app chrome: Home · Bookings · Chat · Profile (Figma CU2).
class CustomerShell extends StatefulWidget {
  const CustomerShell({super.key});

  @override
  State<CustomerShell> createState() => _CustomerShellState();
}

class _CustomerShellState extends State<CustomerShell> {
  int _index = 0;

  void _goTo(int index) {
    if (_index == index) return;
    setState(() => _index = index);
  }

  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider(
          create: (context) => MyRequestsBloc(
            context.read<DispatchesRepository>(),
          )..add(const MyRequestsStarted()),
        ),
        BlocProvider(
          create: (context) => ProfileBloc(
            context.read<ProfileRepository>(),
          )..add(const ProfileStarted()),
        ),
      ],
      child: Scaffold(
        backgroundColor: AppColors.canvas,
        body: IndexedStack(
          index: _index,
          children: [
            HomePage(
              onOpenBookings: () => _goTo(1),
              onOpenChat: () => _goTo(2),
              onOpenProfile: () => _goTo(3),
            ),
            const MyRequestsPage(embedded: true),
            const MyChatsPage(embedded: true),
            const ProfilePage(embedded: true),
          ],
        ),
        bottomNavigationBar: DecoratedBox(
          decoration: const BoxDecoration(
            color: AppColors.white,
            border: Border(top: BorderSide(color: AppColors.line)),
          ),
          child: SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: AppSpacing.xxs),
              child: Row(
                children: [
                  _NavItem(
                    icon: Icons.home_rounded,
                    label: 'Home',
                    selected: _index == 0,
                    onTap: () => _goTo(0),
                  ),
                  _NavItem(
                    icon: Icons.receipt_long_rounded,
                    label: 'Bookings',
                    selected: _index == 1,
                    onTap: () => _goTo(1),
                  ),
                  _NavItem(
                    icon: Icons.chat_bubble_outline_rounded,
                    label: 'Chat',
                    selected: _index == 2,
                    onTap: () => _goTo(2),
                  ),
                  _NavItem(
                    icon: Icons.person_outline_rounded,
                    label: 'Profile',
                    selected: _index == 3,
                    onTap: () => _goTo(3),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _NavItem extends StatelessWidget {
  const _NavItem({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = selected ? AppColors.orange : AppColors.muted;
    return Expanded(
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: AppSpacing.xs),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, color: color, size: 24),
              const SizedBox(height: 2),
              Text(
                label,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: color,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                    ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
