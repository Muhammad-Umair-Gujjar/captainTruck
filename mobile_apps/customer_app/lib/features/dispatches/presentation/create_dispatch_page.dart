import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/money/pkr.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_radii.dart';
import '../../../core/theme/app_shadows.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_card.dart';
import '../data/dispatches_repository.dart';
import 'bloc/create_dispatch_bloc.dart';
import 'bloc/select_routes_bloc.dart';
import 'select_routes_page.dart';
import 'widgets/dispatch_map.dart';

class CreateDispatchPage extends StatefulWidget {
  const CreateDispatchPage({super.key});

  @override
  State<CreateDispatchPage> createState() => _CreateDispatchPageState();
}

class _CreateDispatchPageState extends State<CreateDispatchPage> {
  final _pickupSearch = TextEditingController();
  final _dropoffSearch = TextEditingController();
  final _notes = TextEditingController();

  @override
  void dispose() {
    _pickupSearch.dispose();
    _dropoffSearch.dispose();
    _notes.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      body: BlocConsumer<CreateDispatchBloc, CreateDispatchState>(
        listener: (context, state) {
          if (state.status == CreateDispatchStatus.success &&
              state.created != null) {
            final dispatchId = state.created!.id;
            Navigator.of(context).pushReplacement(
              MaterialPageRoute<void>(
                builder: (_) => BlocProvider(
                  create: (ctx) => SelectRoutesBloc(
                    repository: context.read<DispatchesRepository>(),
                    dispatchId: dispatchId,
                  )..add(const SelectRoutesStarted()),
                  child: const SelectRoutesPage(),
                ),
              ),
            );
          } else if (state.message != null &&
              (state.status == CreateDispatchStatus.failure ||
                  state.status == CreateDispatchStatus.editing)) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(state.message!)),
            );
          }
        },
        builder: (context, state) {
          return Stack(
            children: [
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                height: MediaQuery.sizeOf(context).height * 0.42,
                child: DispatchMap(
                  pickup: state.pickup,
                  dropoff: state.dropoff,
                  expand: true,
                  borderRadius: 0,
                  onTap: (point) => context
                      .read<CreateDispatchBloc>()
                      .add(CreateDispatchMapTapped(point)),
                ),
              ),
              SafeArea(
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.sm),
                  child: Row(
                    children: [
                      Material(
                        color: AppColors.white,
                        shape: const CircleBorder(),
                        elevation: 2,
                        child: IconButton(
                          onPressed: () => Navigator.of(context).maybePop(),
                          icon: const Icon(Icons.arrow_back_rounded),
                        ),
                      ),
                      const SizedBox(width: AppSpacing.sm),
                      Expanded(
                        child: Material(
                          color: AppColors.white,
                          borderRadius: AppRadii.pillAll,
                          elevation: 2,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: AppSpacing.md,
                              vertical: AppSpacing.sm,
                            ),
                            child: Text(
                              'Book a truck',
                              style: Theme.of(context)
                                  .textTheme
                                  .titleMedium
                                  ?.copyWith(fontWeight: FontWeight.w800),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              DraggableScrollableSheet(
                initialChildSize: 0.62,
                minChildSize: 0.45,
                maxChildSize: 0.92,
                builder: (context, scrollController) {
                  return Container(
                    decoration: BoxDecoration(
                      color: AppColors.white,
                      borderRadius: const BorderRadius.vertical(
                        top: Radius.circular(AppRadii.sheet),
                      ),
                      boxShadow: AppShadows.card,
                    ),
                    child: ListView(
                      controller: scrollController,
                      padding: const EdgeInsets.fromLTRB(
                        AppSpacing.lg,
                        AppSpacing.sm,
                        AppSpacing.lg,
                        AppSpacing.xl,
                      ),
                      children: [
                        Center(
                          child: Container(
                            width: 40,
                            height: 4,
                            margin: const EdgeInsets.only(bottom: AppSpacing.md),
                            decoration: BoxDecoration(
                              color: AppColors.line,
                              borderRadius: AppRadii.pillAll,
                            ),
                          ),
                        ),
                        Text(
                          'Select truck',
                          style: Theme.of(context)
                              .textTheme
                              .titleLarge
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Recommended for your load · rates in PKR',
                          style: Theme.of(context)
                              .textTheme
                              .bodySmall
                              ?.copyWith(color: AppColors.muted),
                        ),
                        const SizedBox(height: AppSpacing.md),
                        if (state.truckTypes.isEmpty)
                          const AppCard(
                            shadow: false,
                            child: Text('No active truck types available.'),
                          )
                        else
                          ...[
                            for (final t in state.truckTypes) ...[
                              _TruckOption(
                                title: t.name,
                                subtitle: [
                                  t.code,
                                  if (t.capacity != null &&
                                      t.capacity!.isNotEmpty)
                                    t.capacity!,
                                  formatPkrCents(t.currentRateCents),
                                ].join(' · '),
                                selected: state.truckTypeId == t.id,
                                onTap: () => context
                                    .read<CreateDispatchBloc>()
                                    .add(CreateDispatchTruckTypeChanged(t.id)),
                              ),
                              const SizedBox(height: AppSpacing.sm),
                            ],
                          ],
                        AppCard(
                          shadow: false,
                          padding: const EdgeInsets.symmetric(
                            horizontal: AppSpacing.md,
                            vertical: AppSpacing.sm,
                          ),
                          child: Row(
                            children: [
                              const Expanded(
                                child: Text(
                                  'Number of trucks',
                                  style: TextStyle(fontWeight: FontWeight.w700),
                                ),
                              ),
                              IconButton(
                                onPressed: state.truckCount <= 1
                                    ? null
                                    : () => context
                                        .read<CreateDispatchBloc>()
                                        .add(
                                          CreateDispatchTruckCountChanged(
                                            state.truckCount - 1,
                                          ),
                                        ),
                                icon: const Icon(Icons.remove_circle_outline),
                                color: AppColors.orange,
                              ),
                              Text(
                                '${state.truckCount}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 18,
                                ),
                              ),
                              IconButton(
                                onPressed: state.truckCount >= 20
                                    ? null
                                    : () => context
                                        .read<CreateDispatchBloc>()
                                        .add(
                                          CreateDispatchTruckCountChanged(
                                            state.truckCount + 1,
                                          ),
                                        ),
                                icon: const Icon(Icons.add_circle_outline),
                                color: AppColors.orange,
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: AppSpacing.lg),
                        Text(
                          'Pickup & drop-off',
                          style: Theme.of(context)
                              .textTheme
                              .titleMedium
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                        const SizedBox(height: AppSpacing.xs),
                        Text(
                          'Tap the map or search an address. Active pin: ${state.pinMode == DispatchPinMode.pickup ? 'pickup' : 'drop-off'}.',
                          style: Theme.of(context)
                              .textTheme
                              .bodySmall
                              ?.copyWith(color: AppColors.muted),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        Row(
                          children: [
                            Expanded(
                              child: _PinChip(
                                label: 'Pickup pin',
                                selected:
                                    state.pinMode == DispatchPinMode.pickup,
                                onTap: () => context
                                    .read<CreateDispatchBloc>()
                                    .add(
                                      const CreateDispatchPinModeChanged(
                                        DispatchPinMode.pickup,
                                      ),
                                    ),
                              ),
                            ),
                            const SizedBox(width: AppSpacing.sm),
                            Expanded(
                              child: _PinChip(
                                label: 'Drop-off pin',
                                selected:
                                    state.pinMode == DispatchPinMode.dropoff,
                                onTap: () => context
                                    .read<CreateDispatchBloc>()
                                    .add(
                                      const CreateDispatchPinModeChanged(
                                        DispatchPinMode.dropoff,
                                      ),
                                    ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: AppSpacing.md),
                        _AddressField(
                          label: 'Pickup address',
                          controller: _pickupSearch,
                          hint: state.pickupAddress.isEmpty
                              ? 'Search or pin on map'
                              : state.pickupAddress,
                          onChanged: (v) => context
                              .read<CreateDispatchBloc>()
                              .add(CreateDispatchPickupAddressChanged(v)),
                          onSearch: () => context
                              .read<CreateDispatchBloc>()
                              .add(
                                CreateDispatchSearchRequested(
                                  query: _pickupSearch.text,
                                  target: DispatchPinMode.pickup,
                                ),
                              ),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        _AddressField(
                          label: 'Drop-off address',
                          controller: _dropoffSearch,
                          hint: state.dropoffAddress.isEmpty
                              ? 'Search or pin on map'
                              : state.dropoffAddress,
                          onChanged: (v) => context
                              .read<CreateDispatchBloc>()
                              .add(CreateDispatchDropoffAddressChanged(v)),
                          onSearch: () => context
                              .read<CreateDispatchBloc>()
                              .add(
                                CreateDispatchSearchRequested(
                                  query: _dropoffSearch.text,
                                  target: DispatchPinMode.dropoff,
                                ),
                              ),
                        ),
                        if (state.searching)
                          const Padding(
                            padding: EdgeInsets.only(top: AppSpacing.sm),
                            child: LinearProgressIndicator(),
                          ),
                        if (state.suggestions.isNotEmpty) ...[
                          const SizedBox(height: AppSpacing.xs),
                          for (final s in state.suggestions)
                            ListTile(
                              dense: true,
                              contentPadding: EdgeInsets.zero,
                              leading: const Icon(
                                Icons.place_outlined,
                                color: AppColors.orange,
                              ),
                              title: Text(s.displayName),
                              onTap: () {
                                final target =
                                    state.searchTarget ?? state.pinMode;
                                context.read<CreateDispatchBloc>().add(
                                      CreateDispatchSuggestionSelected(
                                        suggestion: s,
                                        target: target,
                                      ),
                                    );
                                if (target == DispatchPinMode.pickup) {
                                  _pickupSearch.text = s.displayName;
                                } else {
                                  _dropoffSearch.text = s.displayName;
                                }
                              },
                            ),
                        ],
                        const SizedBox(height: AppSpacing.sm),
                        TextField(
                          controller: _notes,
                          maxLines: 2,
                          decoration: const InputDecoration(
                            labelText: 'Notes (optional)',
                          ),
                          onChanged: (v) => context
                              .read<CreateDispatchBloc>()
                              .add(CreateDispatchNotesChanged(v)),
                        ),
                        const SizedBox(height: AppSpacing.lg),
                        AppButton(
                          label: 'Continue to routes',
                          loading:
                              state.status == CreateDispatchStatus.submitting,
                          icon: Icons.route_rounded,
                          onPressed: state.status ==
                                  CreateDispatchStatus.submitting
                              ? null
                              : () => context
                                  .read<CreateDispatchBloc>()
                                  .add(const CreateDispatchSubmitted()),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        Text(
                          'Next: pick an OSM route and review the AI trip estimate.',
                          textAlign: TextAlign.center,
                          style: Theme.of(context)
                              .textTheme
                              .bodySmall
                              ?.copyWith(color: AppColors.muted),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ],
          );
        },
      ),
    );
  }
}

class _TruckOption extends StatelessWidget {
  const _TruckOption({
    required this.title,
    required this.subtitle,
    required this.selected,
    required this.onTap,
  });

  final String title;
  final String subtitle;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      onTap: onTap,
      shadow: false,
      borderColor: selected ? AppColors.orange : AppColors.line,
      color: selected ? AppColors.orangeSoft : AppColors.white,
      child: Row(
        children: [
          Icon(
            selected ? Icons.radio_button_checked : Icons.radio_button_off,
            color: selected ? AppColors.orange : AppColors.muted,
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
                Text(
                  subtitle,
                  style: const TextStyle(color: AppColors.muted, fontSize: 13),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _PinChip extends StatelessWidget {
  const _PinChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? AppColors.navy : AppColors.canvas,
      borderRadius: AppRadii.pillAll,
      child: InkWell(
        onTap: onTap,
        borderRadius: AppRadii.pillAll,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontWeight: FontWeight.w700,
              color: selected ? AppColors.white : AppColors.ink,
            ),
          ),
        ),
      ),
    );
  }
}

class _AddressField extends StatelessWidget {
  const _AddressField({
    required this.label,
    required this.controller,
    required this.hint,
    required this.onChanged,
    required this.onSearch,
  });

  final String label;
  final TextEditingController controller;
  final String hint;
  final ValueChanged<String> onChanged;
  final VoidCallback onSearch;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        prefixIcon: const Icon(Icons.search_rounded),
        suffixIcon: IconButton(
          tooltip: 'Search',
          onPressed: onSearch,
          icon: const Icon(Icons.arrow_forward_rounded),
          color: AppColors.orange,
        ),
      ),
      onChanged: onChanged,
      onSubmitted: (_) => onSearch(),
    );
  }
}
