import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowsClockwiseIcon,
  ImagesIcon,
  PaperPlaneTiltIcon,
  ShareNetworkIcon,
  UserFocusIcon,
  XIcon,
} from 'phosphor-react-native';
import { memo, useCallback, useMemo, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { FlatList } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FaceFilterCanvas } from './FaceFilterCanvas';
import {
  nativeRebuildHint,
  SNAPCAM_BLACK,
  SNAPCAM_GLASS,
  SNAPCAM_GLASS_BORDER,
  SNAPCAM_YELLOW,
} from './constants';
import { getExpoCameraModule } from './expoCamera';
import { ORIGINAL_FILTER, SNAPCAM_FILTERS } from './filterCatalog';
import { triggerHaptic } from './haptics';
import type { FaceFilter } from './types';
import { useSnapCamSession } from './useSnapCamSession';

const CameraView = getExpoCameraModule()?.CameraView;

function AppText({
  type = 'medium',
  style,
  ...props
}: {
  type?: 'medium' | 'bold';
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
}) {
  return (
    <Text
      {...props}
      style={[{ fontWeight: type === 'bold' ? '700' : '500' }, style]}
    />
  );
}

const catalogKeyExtractor = (item: FaceFilter) => item.id;

const GlassIconButton = memo(function GlassIconButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole='button'
      accessibilityLabel={label}
      style={({ pressed }) => [styles.glassButton, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
});

const LensChip = memo(function LensChip({
  filter,
  selected,
  onSelect,
}: {
  filter: FaceFilter;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const onPress = useCallback(() => {
    void triggerHaptic('tap');
    onSelect(filter.id);
  }, [filter.id, onSelect]);
  const isOriginal = filter.id === ORIGINAL_FILTER.id;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole='button'
      accessibilityLabel={filter.label}
      accessibilityState={{ selected }}
      style={styles.lensChip}
    >
      <View style={[styles.lensRing, selected && styles.lensRingSelected]}>
        {isOriginal ? (
          <View style={styles.originalLens}>
            <UserFocusIcon size={26} color={SNAPCAM_YELLOW} weight='bold' />
          </View>
        ) : (
          <Image source={filter.thumbnail} style={styles.lensImage} />
        )}
      </View>
      <AppText
        type={selected ? 'bold' : 'medium'}
        numberOfLines={1}
        style={[styles.lensLabel, selected && styles.lensLabelSelected]}
      >
        {filter.label}
      </AppText>
    </Pressable>
  );
});

const LensStrip = memo(function LensStrip({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const renderItem = useCallback<ListRenderItem<FaceFilter>>(
    ({ item }) => (
      <LensChip filter={item} selected={item.id === selectedId} onSelect={onSelect} />
    ),
    [onSelect, selectedId]
  );

  return (
    <FlatList
      horizontal
      data={SNAPCAM_FILTERS}
      keyExtractor={catalogKeyExtractor}
      extraData={selectedId}
      renderItem={renderItem}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.lensContent}
    />
  );
});

function NativeRebuildNotice() {
  return (
    <View style={styles.centered}>
      <View style={styles.badge}>
        <AppText type='bold' style={styles.badgeText}>
          DEMO
        </AppText>
      </View>
      <AppText type='bold' style={styles.noticeTitle}>
        Native rebuild needed
      </AppText>
      <AppText type='medium' style={styles.noticeBody}>
        {nativeRebuildHint()}
      </AppText>
    </View>
  );
}

function DetectingNotice() {
  return (
    <View style={styles.centered}>
      <ActivityIndicator size='large' color={SNAPCAM_YELLOW} />
      <AppText type='bold' style={styles.detectingTitle}>
        Finding your face
      </AppText>
      <AppText type='medium' style={styles.noticeBody}>
        One still, one mesh, then every lens is instant.
      </AppText>
    </View>
  );
}

function CameraCapture({
  cameraRef,
  facing,
  filterId,
  topInset,
  bottomInset,
  onReady,
  onLibrary,
  onCapture,
  onFlip,
  onSelectFilter,
}: {
  cameraRef: ReturnType<typeof useSnapCamSession>['cameraRef'];
  facing: ReturnType<typeof useSnapCamSession>['facing'];
  filterId: string;
  topInset: number;
  bottomInset: number;
  onReady: () => void;
  onLibrary: () => void;
  onCapture: () => void;
  onFlip: () => void;
  onSelectFilter: (id: string) => void;
}) {
  const selected = SNAPCAM_FILTERS.find((filter) => filter.id === filterId) ?? SNAPCAM_FILTERS[0];

  if (!CameraView) {
    return null;
  }

  return (
    <View style={styles.fill}>
      <CameraView
        ref={cameraRef}
        style={styles.fill}
        facing={facing}
        mode='picture'
        mirror={facing === 'front'}
        onCameraReady={onReady}
      />
      <View pointerEvents='none' style={styles.faceGuideWrap}>
        <View style={styles.faceGuide} />
      </View>
      <LinearGradient
        colors={['rgba(0,0,0,0.55)', 'transparent']}
        style={styles.topFade}
        pointerEvents='none'
      />
      <View style={[styles.topBar, { top: topInset + 8 }]} pointerEvents='box-none'>
        <View style={styles.headerSpacer} />
        <View style={styles.wordmarkWrap}>
          <AppText type='bold' style={styles.wordmark}>
            SNAPCAM
          </AppText>
          <View style={styles.badge}>
            <AppText type='bold' style={styles.badgeText}>
              DEMO
            </AppText>
          </View>
        </View>
        <GlassIconButton label='Flip camera' onPress={onFlip}>
          <ArrowsClockwiseIcon size={22} color='#FFFFFF' weight='bold' />
        </GlassIconButton>
      </View>
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.88)']}
        style={[styles.bottomFade, { paddingBottom: Math.max(bottomInset, 16) }]}
      >
        <AppText type='bold' style={styles.activeLensName}>
          {selected.label}
        </AppText>
        <LensStrip selectedId={filterId} onSelect={onSelectFilter} />
        <View style={styles.shutterRow}>
          <GlassIconButton label='Pick from library' onPress={onLibrary}>
            <ImagesIcon size={22} color='#FFFFFF' weight='bold' />
          </GlassIconButton>
          <Pressable
            onPress={onCapture}
            accessibilityRole='button'
            accessibilityLabel='Take photo'
            style={({ pressed }) => [styles.shutterOuter, pressed && styles.shutterPressed]}
          >
            <View style={styles.shutterInner} />
          </Pressable>
          <View style={styles.headerSpacer} />
        </View>
      </LinearGradient>
    </View>
  );
}

function FilterEditor({
  photo,
  filterId,
  canvasRef,
  isExporting,
  topInset,
  bottomInset,
  onSelectFilter,
  onRetake,
  onExport,
}: {
  photo: NonNullable<ReturnType<typeof useSnapCamSession>['sessionPhoto']>;
  filterId: string;
  canvasRef: ReturnType<typeof useSnapCamSession>['canvasRef'];
  isExporting: boolean;
  topInset: number;
  bottomInset: number;
  onSelectFilter: (id: string) => void;
  onRetake: () => void;
  onExport: () => void;
}) {
  const selected = SNAPCAM_FILTERS.find((filter) => filter.id === filterId) ?? SNAPCAM_FILTERS[0];

  return (
    <View style={styles.fill}>
      <FaceFilterCanvas photo={photo} filterId={filterId} canvasRef={canvasRef} />
      <LinearGradient
        colors={['rgba(0,0,0,0.55)', 'transparent']}
        style={styles.topFade}
        pointerEvents='none'
      />
      <View style={[styles.topBar, { top: topInset + 8 }]} pointerEvents='box-none'>
        <GlassIconButton label='Retake photo' onPress={onRetake}>
          <XIcon size={22} color='#FFFFFF' weight='bold' />
        </GlassIconButton>
        <AppText type='bold' style={styles.editorFilterName}>
          {selected.label}
        </AppText>
        <View style={styles.headerSpacer} />
      </View>
      <View style={styles.sideRail}>
        <Pressable
          onPress={onExport}
          disabled={isExporting}
          accessibilityRole='button'
          accessibilityLabel='Share photo'
          style={({ pressed }) => [styles.railButton, pressed && styles.pressed]}
        >
          {isExporting ? (
            <ActivityIndicator size='small' color='#FFFFFF' />
          ) : (
            <ShareNetworkIcon size={22} color='#FFFFFF' weight='bold' />
          )}
          <AppText type='bold' style={styles.railLabel}>
            Share
          </AppText>
        </Pressable>
      </View>
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.9)']}
        style={[styles.bottomFade, { paddingBottom: Math.max(bottomInset, 16) }]}
      >
        <LensStrip selectedId={filterId} onSelect={onSelectFilter} />
        <View style={styles.sendRow}>
          <Pressable
            onPress={onRetake}
            accessibilityRole='button'
            accessibilityLabel='Retake'
            style={({ pressed }) => [styles.retakePill, pressed && styles.pressed]}
          >
            <AppText type='bold' style={styles.retakeText}>
              Retake
            </AppText>
          </Pressable>
          <Pressable
            onPress={onExport}
            disabled={isExporting}
            accessibilityRole='button'
            accessibilityLabel='Share SnapCam photo'
            style={({ pressed }) => [
              styles.sendButton,
              pressed && styles.pressed,
              isExporting && styles.sendDisabled,
            ]}
          >
            {isExporting ? (
              <ActivityIndicator size='small' color={SNAPCAM_BLACK} />
            ) : (
              <PaperPlaneTiltIcon size={20} color={SNAPCAM_BLACK} weight='fill' />
            )}
            <AppText type='bold' style={styles.sendText}>
              Send
            </AppText>
          </Pressable>
        </View>
      </LinearGradient>
    </View>
  );
}

export default function SnapCamApp() {
  const insets = useSafeAreaInsets();
  const {
    canvasRef,
    cameraRef,
    permission,
    requestPermission,
    facing,
    sessionPhoto,
    selectedFilterId,
    setSelectedFilterId,
    isDetecting,
    isExporting,
    nativeReady,
    showCamera,
    setCameraReady,
    handleFlip,
    handleCapture,
    handleLibrary,
    handleRetake,
    handleExport,
  } = useSnapCamSession();

  const handleSelectFilter = useCallback(
    (id: string) => {
      setSelectedFilterId(id);
    },
    [setSelectedFilterId]
  );

  const handleSnap = useCallback(() => {
    void triggerHaptic('place');
    void handleCapture();
  }, [handleCapture]);

  const handleShare = useCallback(() => {
    void triggerHaptic('success');
    void handleExport();
  }, [handleExport]);

  const permissionBody = useMemo(() => {
    if (!permission) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size='large' color={SNAPCAM_YELLOW} />
        </View>
      );
    }

    if (!permission.granted) {
      const blocked = permission.canAskAgain === false;
      return (
        <View style={styles.centered}>
          <View style={styles.badge}>
            <AppText type='bold' style={styles.badgeText}>
              DEMO
            </AppText>
          </View>
          <AppText type='bold' style={styles.wordmarkLarge}>
            SNAPCAM
          </AppText>
          <AppText type='medium' style={styles.noticeBody}>
            Point, snap, morph. Camera takes one still, then every face lens is instant.
          </AppText>
          <Pressable
            onPress={blocked ? () => void Linking.openSettings() : () => void requestPermission()}
            style={({ pressed }) => [styles.sendButton, styles.permissionButton, pressed && styles.pressed]}
          >
            <AppText type='bold' style={styles.sendText}>
              {blocked ? 'Open Settings' : 'Allow Camera'}
            </AppText>
          </Pressable>
        </View>
      );
    }

    return null;
  }, [permission, requestPermission]);

  return (
    <View style={styles.screen}>
      <StatusBar style='light' />
      <View style={styles.body}>
        {!nativeReady ? (
          <NativeRebuildNotice />
        ) : permissionBody ? (
          permissionBody
        ) : isDetecting ? (
          <DetectingNotice />
        ) : sessionPhoto ? (
          <FilterEditor
            photo={sessionPhoto}
            filterId={selectedFilterId}
            canvasRef={canvasRef}
            isExporting={isExporting}
            topInset={insets.top}
            bottomInset={insets.bottom}
            onSelectFilter={handleSelectFilter}
            onRetake={handleRetake}
            onExport={handleShare}
          />
        ) : showCamera ? (
          <CameraCapture
            cameraRef={cameraRef}
            facing={facing}
            filterId={selectedFilterId}
            topInset={insets.top}
            bottomInset={insets.bottom}
            onReady={() => setCameraReady(true)}
            onLibrary={() => void handleLibrary()}
            onCapture={handleSnap}
            onFlip={handleFlip}
            onSelectFilter={handleSelectFilter}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: SNAPCAM_BLACK,
    flex: 1,
  },
  body: {
    flex: 1,
  },
  fill: {
    flex: 1,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 36,
  },
  topFade: {
    height: 140,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    left: 0,
    paddingHorizontal: 16,
    paddingTop: 0,
    position: 'absolute',
    right: 0,
    zIndex: 10,
  },
  wordmarkWrap: {
    alignItems: 'center',
    gap: 6,
  },
  wordmark: {
    color: SNAPCAM_YELLOW,
    fontSize: 18,
    letterSpacing: 2.4,
  },
  wordmarkLarge: {
    color: SNAPCAM_YELLOW,
    fontSize: 36,
    letterSpacing: 4,
    marginBottom: 12,
    marginTop: 10,
  },
  badge: {
    backgroundColor: SNAPCAM_YELLOW,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    color: SNAPCAM_BLACK,
    fontSize: 10,
    letterSpacing: 1.4,
  },
  editorFilterName: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  glassButton: {
    alignItems: 'center',
    backgroundColor: SNAPCAM_GLASS,
    borderColor: SNAPCAM_GLASS_BORDER,
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  pressed: {
    opacity: 0.72,
  },
  headerSpacer: {
    height: 44,
    width: 44,
  },
  faceGuideWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  faceGuide: {
    borderColor: 'rgba(255, 252, 0, 0.28)',
    borderRadius: 160,
    borderWidth: 2,
    height: 280,
    width: 210,
  },
  bottomFade: {
    bottom: 0,
    gap: 12,
    left: 0,
    paddingTop: 48,
    position: 'absolute',
    right: 0,
  },
  activeLensName: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  lensContent: {
    gap: 14,
    paddingHorizontal: 20,
  },
  lensChip: {
    alignItems: 'center',
    gap: 6,
    width: 74,
  },
  lensRing: {
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: 32,
    borderWidth: 2,
    height: 64,
    overflow: 'hidden',
    width: 64,
  },
  lensRingSelected: {
    borderColor: SNAPCAM_YELLOW,
    borderWidth: 3,
    transform: [{ scale: 1.08 }],
  },
  lensImage: {
    height: '100%',
    width: '100%',
  },
  originalLens: {
    alignItems: 'center',
    backgroundColor: '#111111',
    flex: 1,
    justifyContent: 'center',
  },
  lensLabel: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 11,
    textAlign: 'center',
  },
  lensLabelSelected: {
    color: SNAPCAM_YELLOW,
  },
  shutterRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingTop: 4,
  },
  shutterOuter: {
    alignItems: 'center',
    borderColor: '#FFFFFF',
    borderRadius: 40,
    borderWidth: 5,
    height: 80,
    justifyContent: 'center',
    width: 80,
  },
  shutterPressed: {
    transform: [{ scale: 0.94 }],
  },
  shutterInner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    height: 60,
    width: 60,
  },
  sideRail: {
    position: 'absolute',
    right: 16,
    top: '38%',
    zIndex: 10,
  },
  railButton: {
    alignItems: 'center',
    backgroundColor: SNAPCAM_GLASS,
    borderColor: SNAPCAM_GLASS_BORDER,
    borderRadius: 18,
    borderWidth: 1,
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  railLabel: {
    color: '#FFFFFF',
    fontSize: 11,
  },
  sendRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
  },
  retakePill: {
    alignItems: 'center',
    backgroundColor: SNAPCAM_GLASS,
    borderColor: SNAPCAM_GLASS_BORDER,
    borderRadius: 16,
    borderWidth: 1,
    height: 52,
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  retakeText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
  sendButton: {
    alignItems: 'center',
    backgroundColor: SNAPCAM_YELLOW,
    borderRadius: 16,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    height: 52,
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.6,
  },
  sendText: {
    color: SNAPCAM_BLACK,
    fontSize: 16,
  },
  permissionButton: {
    marginTop: 24,
    paddingHorizontal: 28,
    width: '100%',
  },
  noticeTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    marginBottom: 10,
    marginTop: 16,
    textAlign: 'center',
  },
  detectingTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    marginTop: 16,
    textAlign: 'center',
  },
  noticeBody: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
});
