import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_radii.dart';
import '../../../core/theme/app_shadows.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_badge.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/coming_soon.dart';
import '../../../core/widgets/glass_panel.dart';
import '../../dispatches/presentation/widgets/dispatch_map.dart';
import '../data/trip_models.dart';
import 'bloc/live_track_bloc.dart';

class LiveTrackPage extends StatefulWidget {
  const LiveTrackPage({super.key});

  @override
  State<LiveTrackPage> createState() => _LiveTrackPageState();
}

class _LiveTrackPageState extends State<LiveTrackPage> {
  final _mapController = MapController();

  void _recenter(LatLng point) {
    try {
      _mapController.move(point, 14);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      body: BlocConsumer<LiveTrackBloc, LiveTrackState>(
        listenWhen: (prev, next) =>
            prev.location?.lat != next.location?.lat ||
            prev.location?.lng != next.location?.lng,
        listener: (context, state) {
          final loc = state.location;
          if (loc == null) return;
          _recenter(LatLng(loc.lat, loc.lng));
        },
        builder: (context, state) {
          if (state.status == LiveTrackStatus.loading ||
              state.status == LiveTrackStatus.initial) {
            return const Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  CircularProgressIndicator(),
                  SizedBox(height: 12),
                  Text('Connecting to live GPS…'),
                ],
              ),
            );
          }

          if (state.status == LiveTrackStatus.failure && state.trip == null) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.lg),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(state.message ?? 'Failed to start tracking'),
                    const SizedBox(height: AppSpacing.md),
                    AppButton(
                      label: 'Retry',
                      onPressed: () => context
                          .read<LiveTrackBloc>()
                          .add(const LiveTrackStarted()),
                    ),
                  ],
                ),
              ),
            );
          }

          final trip = state.trip;
          final loc = state.location;
          final point = loc != null
              ? LatLng(loc.lat, loc.lng)
              : (trip?.lastLat != null && trip?.lastLng != null
                  ? LatLng(trip!.lastLat!, trip.lastLng!)
                  : null);
          final center = point ?? kDefaultMapCenter;
          final stale = loc?.stale == true;

          return Stack(
            children: [
              Positioned.fill(
                child: FlutterMap(
                  mapController: _mapController,
                  options: MapOptions(
                    initialCenter: center,
                    initialZoom: 13,
                  ),
                  children: [
                    TileLayer(
                      urlTemplate:
                          'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                      userAgentPackageName: 'com.captaintruck.customer',
                    ),
                    if (point != null)
                      MarkerLayer(
                        markers: [
                          Marker(
                            point: point,
                            width: 56,
                            height: 56,
                            child: Container(
                              decoration: BoxDecoration(
                                color: stale
                                    ? AppColors.muted
                                    : AppColors.orange,
                                shape: BoxShape.circle,
                                boxShadow: AppShadows.soft,
                              ),
                              child: const Icon(
                                Icons.local_shipping_rounded,
                                color: AppColors.white,
                                size: 28,
                              ),
                            ),
                          ),
                        ],
                      ),
                  ],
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
                      const Spacer(),
                      if (point != null)
                        Material(
                          color: AppColors.white,
                          shape: const CircleBorder(),
                          elevation: 2,
                          child: IconButton(
                            tooltip: 'Recenter',
                            onPressed: () => _recenter(point),
                            icon: const Icon(Icons.my_location_rounded),
                            color: AppColors.orange,
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              Align(
                alignment: Alignment.bottomCenter,
                child: SafeArea(
                  top: false,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(
                      AppSpacing.md,
                      0,
                      AppSpacing.md,
                      AppSpacing.md,
                    ),
                    child: GlassPanel(
                      variant: GlassVariant.sheet,
                      borderRadius: AppRadii.sheet,
                      padding: const EdgeInsets.all(AppSpacing.lg),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(
                                'Live tracking',
                                style: Theme.of(context)
                                    .textTheme
                                    .titleLarge
                                    ?.copyWith(fontWeight: FontWeight.w800),
                              ),
                              const Spacer(),
                              AppBadge(
                                label: state.socketConnected
                                    ? 'Live'
                                    : 'Offline',
                                tone: state.socketConnected
                                    ? AppBadgeTone.green
                                    : AppBadgeTone.muted,
                              ),
                              if (stale) ...[
                                const SizedBox(width: AppSpacing.xs),
                                const AppBadge(
                                  label: 'Stale',
                                  tone: AppBadgeTone.amber,
                                ),
                              ],
                            ],
                          ),
                          const SizedBox(height: AppSpacing.sm),
                          Text(
                            'Trip ${formatTripStatus(trip?.status ?? '—')}',
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              color: AppColors.muted,
                            ),
                          ),
                          if (trip?.driver != null) ...[
                            const SizedBox(height: AppSpacing.md),
                            Row(
                              children: [
                                CircleAvatar(
                                  backgroundColor: AppColors.navy,
                                  child: Text(
                                    trip!.driver!.fullName.isNotEmpty
                                        ? trip.driver!.fullName[0].toUpperCase()
                                        : 'D',
                                    style: const TextStyle(
                                      color: AppColors.white,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: AppSpacing.sm),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        trip.driver!.fullName,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                      Text(
                                        trip.driver!.vehiclePlate ??
                                            'Assigned driver',
                                        style: const TextStyle(
                                          color: AppColors.muted,
                                          fontSize: 13,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                IconButton.filledTonal(
                                  onPressed: () => showComingSoon(
                                    context,
                                    'Call driver',
                                  ),
                                  icon: const Icon(Icons.phone_rounded),
                                ),
                              ],
                            ),
                          ],
                          const SizedBox(height: AppSpacing.md),
                          if (loc != null) ...[
                            Text(
                              '${loc.lat.toStringAsFixed(5)}, ${loc.lng.toStringAsFixed(5)}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Text(
                              'Updated ${_rel(loc.updatedAt)}',
                              style: const TextStyle(
                                color: AppColors.muted,
                                fontSize: 12,
                              ),
                            ),
                          ] else
                            const Text(
                              'Waiting for first GPS fix…',
                              style: TextStyle(color: AppColors.muted),
                            ),
                          const SizedBox(height: AppSpacing.md),
                          AppButton(
                            label: 'Refresh location',
                            icon: Icons.refresh_rounded,
                            onPressed: () => context
                                .read<LiveTrackBloc>()
                                .add(const LiveTrackStarted()),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  String _rel(DateTime t) {
    final d = DateTime.now().difference(t);
    if (d.inSeconds < 5) return 'just now';
    if (d.inSeconds < 60) return '${d.inSeconds}s ago';
    if (d.inMinutes < 60) return '${d.inMinutes}m ago';
    return '${d.inHours}h ago';
  }
}
