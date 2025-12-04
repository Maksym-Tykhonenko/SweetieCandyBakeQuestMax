import { ScrollView as GestureScroll } from 'react-native-gesture-handler';
import React, { useState as useBakeState, useEffect as useBakeEffect } from 'react';
import CameraRoll from '@react-native-camera-roll/camera-roll'; // <-- використати офіційний пакет (v5+)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { candyFontsCanbe } from '../candyFontsCanbe';
const { width: pantryWidth, height: pantryHeight } = require('react-native').Dimensions.get('window');
import wallpapers from '../SweetieDataCandyBake/wallpapers'; // <-- новий імпорт
import {
    Image as OvenImg,
    TouchableOpacity as CandyTouch,
    Share,
    View as PantryView,
    Platform,
    Modal as BakeModal,
    Animated,
    PermissionsAndroid,
    Text as SweetTxtVault,
} from 'react-native';

export default function QuestBakeCandyAchivscs() {
    const STORAGE_SHOWN_WALLPAPERS = '@candy_shown_wallpapers'; // legacy (kept for compat)
    const STORAGE_DAY_WALLPAPER_MAP = '@candy_day_wallpaper_map'; // dayIndex -> wallpaperId

    // local state (renamed)
    const [isLoadingWalls, setIsLoadingWalls] = useBakeState(true);
    const [saveDialogVisible, setSaveDialogVisible] = useBakeState(false);
    const [saveDialogMessage, setSaveDialogMessage] = useBakeState<string>('');
    // store only owned wallpapers for rendering
    const [ownedWallpapers, setOwnedWallpapers] = useBakeState<any[]>([]);
    const dialogAnimRef = React.useRef(new Animated.Value(0)).current;

    // animate dialog in/out (renamed)
    const revealDialog = (text: string) => {
        setSaveDialogMessage(text);
        setSaveDialogVisible(true);
        dialogAnimRef.setValue(0);
        Animated.timing(dialogAnimRef, { toValue: 1, duration: 280, useNativeDriver: true }).start();
    };
    const hideDialog = () => {
        Animated.timing(dialogAnimRef, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => {
            setSaveDialogVisible(false);
            setSaveDialogMessage('');
        });
    };

    // load owned wallpaper ids from AsyncStorage and build list (renamed)
    useBakeEffect(() => {
        let cancelled = false;
        const loadOwned = async () => {
            try {
                const mapRaw = await AsyncStorage.getItem(STORAGE_DAY_WALLPAPER_MAP);
                if (mapRaw) {
                    const dayMap: Record<string, number> = JSON.parse(mapRaw);
                    const ids = Array.from(new Set(Object.values(dayMap)));
                    const userWalls = wallpapers.filter(w => ids.includes(w.id));
                    setOwnedWallpapers(userWalls);
                } else {
                    const raw = await AsyncStorage.getItem(STORAGE_SHOWN_WALLPAPERS);
                    const ids: number[] = raw ? JSON.parse(raw) : [];
                    const userWalls = wallpapers.filter(w => ids.includes(w.id));
                    setOwnedWallpapers(userWalls);
                }
            } catch (e) {
                console.warn('Load owned wallpapers error', e);
            } finally {
                if (!cancelled) setIsLoadingWalls(false);
            }
        };
        loadOwned();
        return () => { cancelled = true; };
    }, []);

    // permission helper for Android (renamed)
    const checkAndroidStoragePermission = async () => {
        if (Platform.OS !== 'android') return true;
        try {
            const toRequest: string[] = [];
            if (PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE) {
                toRequest.push(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
            }
            if (PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE) {
                toRequest.push(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
            }
            if (toRequest.length === 0) return true;
            if (toRequest.length === 1) {
                const granted = await PermissionsAndroid.request(toRequest[0], {
                    title: 'Save image to Photos',
                    message: 'App needs permission to save images to your device',
                    buttonPositive: 'OK',
                });
                return granted === PermissionsAndroid.RESULTS.GRANTED;
            } else {
                const results = await PermissionsAndroid.requestMultiple(toRequest);
                const allGranted = Object.values(results).every(v => v === PermissionsAndroid.RESULTS.GRANTED);
                return allGranted;
            }
        } catch (e) {
            console.warn('Permission error', e);
            return false;
        }
    };

    // save single wallpaper to camera roll (renamed)
    const saveBackdropToCameraRoll = async (wall: any) => {
        try {
            const ok = await checkAndroidStoragePermission();
            if (!ok) {
                revealDialog('Permission denied');
                return;
            }

            // resolve uri from require(...) asset
            const resolved = (OvenImg as any).resolveAssetSource
                ? (OvenImg as any).resolveAssetSource(wall.wallpaper)
                : null;
            const uri = resolved && resolved.uri ? resolved.uri : null;
            if (!uri) {
                revealDialog('Unable to resolve image');
                return;
            }

            // prefer the static import if present, otherwise try known package names
            let CameraLib: any = (CameraRoll as any) || null;
            if (!CameraLib) {
                try {
                    // @ts-ignore
                    CameraLib = require('@react-native-camera-roll/camera-roll');
                } catch (e1) {
                    try {
                        // @ts-ignore
                        CameraLib = require('@react-native-cameraroll/cameraroll');
                    } catch (e2) {
                        CameraLib = null;
                    }
                }
            }

            // If CameraRoll is available, try to save; otherwise fall back to Share sheet.
            let saved = false;
            if (CameraLib && (typeof CameraLib.save === 'function' || typeof CameraLib.saveToCameraRoll === 'function')) {
                try {
                    if (typeof CameraLib.save === 'function') {
                        await CameraLib.save(uri, { type: 'photo', album: 'SweetieCandy' });
                    } else {
                        try {
                            await CameraLib.saveToCameraRoll(uri, 'photo');
                        } catch (eSaveLegacy) {
                            await CameraLib.saveToCameraRoll(uri);
                        }
                    }
                    saved = true;
                    revealDialog('Saved to Photos');
                } catch (saveErr) {
                    console.warn('CameraRoll save failed', saveErr);
                    saved = false;
                }
            }

            if (!saved) {
                // fallback: open share sheet so user can save the image manually
                try {
                    await Share.share({ url: uri });
                    revealDialog('Share sheet opened — use "Save" to store the image');
                } catch (se) {
                    console.warn('Share fallback failed', se);
                    revealDialog('Save failed');
                }
            }
        } catch (e) {
            console.warn('Save wallpaper error', e);
            revealDialog('Save failed');
        }
    };

    return (
        <PantryView style={{ flex: 1, paddingTop: 24, alignItems: 'center' }}>
            {/* Header */}
            <OvenImg
                source={require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/sweetCandyCollectAndBake.png')}
                resizeMode="contain"
                style={{
                    width: pantryWidth * 0.6,
                    height: pantryHeight * 0.12,
                    marginBottom: 12,
                }}
            />

            {isLoadingWalls ? (
                <SweetTxtVault>Loading…</SweetTxtVault>
            ) : ownedWallpapers.length === 0 ? (
                <PantryView style={{ width: pantryWidth * 0.9, alignItems: 'center', marginTop: 40 }}>
                    <SweetTxtVault style={{ fontSize: pantryWidth * 0.05, color: 'white', fontFamily: candyFontsCanbe?.bakeMontserratRegular, marginTop: pantryHeight * 0.3 }}>
                        You don't have a collection yet.
                    </SweetTxtVault>
                </PantryView>
            ) : (
                <GestureScroll contentContainerStyle={{ alignItems: 'center', paddingBottom: 60 }}>
                    {/* simple 2-column grid */}
                    <PantryView style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
                        {ownedWallpapers.map((w, i) => (
                            <PantryView
                                key={`wall-${w.id}-${i}`}
                                style={{
                                    overflow: 'hidden',
                                    backgroundColor: '#fff',
                                    height: pantryHeight * 0.28,
                                    margin: pantryWidth * 0.03,
                                    width: pantryWidth * 0.44,
                                }}
                            >
                                {/* image */}
                                <OvenImg
                                    source={w.wallpaper}
                                    resizeMode="stretch"
                                    style={{ width: '100%', height: '100%' }}
                                />
                                {/* save button top-right */}
                                <CandyTouch
                                    onPress={() => saveBackdropToCameraRoll(w)}
                                    style={{
                                        borderRadius: pantryWidth * 0.019,
                                        padding: pantryWidth * 0.03,
                                        right: 8,
                                        top: 8,
                                        backgroundColor: 'rgba(255,255,255,0.9)',
                                        position: 'absolute',
                                    }}
                                >
                                    <OvenImg
                                        source={require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/saveWallcandypaper.png')}
                                        style={{ width: pantryWidth * 0.05, height: pantryWidth * 0.05 }}
                                        resizeMode='contain'
                                    />
                                </CandyTouch>
                            </PantryView>
                        ))}
                    </PantryView>
                </GestureScroll>
            )}

            {/* Animated success/error modal */}
            <BakeModal transparent visible={saveDialogVisible} animationType="none" onRequestClose={hideDialog}>
                <PantryView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' }}>
                    <Animated.View
                        style={{
                            alignItems: 'center',
                            width: pantryWidth * 0.78,
                            padding: 20,
                            backgroundColor: '#fff',
                            borderRadius: 12,
                            transform: [
                                {
                                    scale: dialogAnimRef.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }),
                                },
                            ],
                            opacity: dialogAnimRef,
                        }}
                    >
                        <SweetTxtVault style={{ fontSize: 18, marginBottom: 8 }}>{saveDialogMessage}</SweetTxtVault>
                        <CandyTouch
                            onPress={hideDialog}
                            style={{ marginTop: 8, backgroundColor: '#5B2BD9', paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20 }}
                        >
                            <SweetTxtVault style={{ color: '#fff' }}>OK</SweetTxtVault>
                        </CandyTouch>
                    </Animated.View>
                </PantryView>
            </BakeModal>
        </PantryView>
    );
}