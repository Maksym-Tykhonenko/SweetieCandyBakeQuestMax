import HeaderWithCandiesAmont from './HeaderWithCandiesAmont';
import { Dimensions, View as GameRootView, Animated as GameAnimated, TouchableOpacity as GameTouch, Image as GameImage, DeviceEventEmitter } from 'react-native';
import React, { useState as useCandyState, useEffect as useCandyEffect, useRef } from 'react';
const { width: stageW, height: stageH } = Dimensions.get('window');
import { candyFontsCanbe } from '../candyFontsCanbe';
import AsyncStorage from '@react-native-async-storage/async-storage';


export default function SwetyCandyCandiesDropGame() {
    // stash counts
    const [stashCounts, setStashCounts] = useCandyState({ green: 0, yellow: 0, purple: 0 });

    // falling pieces array
    type PieceColor = 'green' | 'yellow' | 'purple';
    type Droplet = { id: number; color: PieceColor; x: number; yAnim: GameAnimated.Value; scale?: GameAnimated.Value; };
    const [fallingPieces, setFallingPieces] = useCandyState<Droplet[]>([]);
    const nextPieceId = useRef(1);
    const spawnTimerRef = useRef<number | null>(null);
    const animMapRef = useRef<{ [key: number]: GameAnimated.CompositeAnimation | null }>({});

    // assets
    const pieceAssets = {
        green: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/greenCandy.png'),
        yellow: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/yellowBakeCandy.png'),
        purple: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/purpleCandyBake.png'),
    };

    // HUD / piece sizes
    const HUD_HEIGHT = Math.max(48, stageH * 0.07);
    const PIECE_SIZE = Math.min(72, stageW * 0.14);
    const SPAWN_MARGIN = stageW * 0.04;

    // load persisted counts on mount
    useCandyEffect(() => {
        (async () => {
            try {
                const keys = ['greenCandy', 'yellowCandy', 'purpleCandy'];
                const results = await AsyncStorage.multiGet(keys);
                const map: any = {};
                results.forEach(([k, v]) => map[k] = v);
                setStashCounts({
                    green: parseInt(map['greenCandy'] || '0', 10) || 0,
                    yellow: parseInt(map['yellowCandy'] || '0', 10) || 0,
                    purple: parseInt(map['purpleCandy'] || '0', 10) || 0
                });
            } catch (e) {
                // ignore
            }
        })();
    }, []);

    // helper to persist stash counts
    const persistStash = async (newCounts: any) => {
        try {
            await AsyncStorage.multiSet([
                ['greenCandy', String(newCounts.green)],
                ['yellowCandy', String(newCounts.yellow)],
                ['purpleCandy', String(newCounts.purple)]
            ]);
        } catch (e) { /* ignore */ }
    };

    // spawn a piece
    const spawnPiece = () => {
        const id = nextPieceId.current++;
        const types: PieceColor[] = ['green', 'yellow', 'purple'];
        const color = types[Math.floor(Math.random() * types.length)];
        const x = SPAWN_MARGIN + Math.random() * (stageW - SPAWN_MARGIN * 2 - PIECE_SIZE);
        const yAnim = new GameAnimated.Value(-PIECE_SIZE - (Math.random() * 40));
        const scale = new GameAnimated.Value(1);

        const piece: Droplet = { id, color, x, yAnim, scale };
        setFallingPieces(prev => [...prev, piece]);

        // animate down
        const duration = 4200 + Math.floor(Math.random() * 2600); // 4.2s-6.8s
        const toValue = stageH + PIECE_SIZE;
        const animation = GameAnimated.timing(yAnim, { toValue, duration, useNativeDriver: true });
        animMapRef.current[id] = animation;
        animation.start(({ finished }) => {
            if (finished) {
                setFallingPieces(prev => prev.filter(p => p.id !== id));
                animMapRef.current[id] = null;
            }
        });
    };

    // start spawn loop
    useCandyEffect(() => {
        // immediate spawn a few for denser start
        for (let i = 0; i < 5; i++) spawnPiece();
        spawnTimerRef.current = setInterval(spawnPiece, 700) as unknown as number;
        return () => {
            if (spawnTimerRef.current) clearInterval(spawnTimerRef.current);
            // stop all animations
            Object.keys(animMapRef.current).forEach(k => {
                const key = Number(k);
                if (animMapRef.current[key]) {
                    try { (animMapRef.current[key] as any).stop && (animMapRef.current[key] as any).stop(); } catch (e) { }
                }
            });
        };
    }, []);

    const TASK_STORAGE = '@candy_week_tasks_v1';

    // update week tasks: increment tasks that mention the piece color or candy keywords
    const advanceTaskForCandy = async (color: PieceColor, amount = 1) => {
        try {
            const raw = await AsyncStorage.getItem(TASK_STORAGE);
            let changed = false;
            let parsed: any = null;
            if (raw) {
                parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.days)) {
                    const keyword = color.toLowerCase();
                    parsed.days = parsed.days.map((day: any[]) =>
                        day.map((t: any) => {
                            const title = String(t.title || '').toLowerCase();
                            if (title.includes(keyword) || title.includes('candy') || title.includes('collect')) {
                                const before = Number(t.current || 0);
                                const target = Number(t.target || 0);
                                const after = Math.min(target, before + amount);
                                if (after !== before) {
                                    t.current = after;
                                    changed = true;
                                }
                            }
                            return t;
                        })
                    );
                    if (changed) {
                        await AsyncStorage.setItem(TASK_STORAGE, JSON.stringify(parsed));
                    }
                }
            }
            // Emit event so other screens (ачівки) can update immediately
            try {
                DeviceEventEmitter.emit('tasksUpdated', { color, amount, changed, tasks: parsed });
            } catch (emitErr) {
                // ignore emitter errors
            }
        } catch (e) {
            // ignore storage errors
            try { DeviceEventEmitter.emit('tasksUpdated', { color, amount, changed: false }); } catch (_) {}
        }
    };

    // catch piece on tap
    const catchPiece = async (id: number, color: PieceColor) => {
        // stop animation
        if (animMapRef.current[id]) {
            try { (animMapRef.current[id] as any).stop && (animMapRef.current[id] as any).stop(); } catch (e) { }
            animMapRef.current[id] = null;
        }
        // remove from screen
        setFallingPieces(prev => prev.filter(p => p.id !== id));
        // increment and persist
        const key = color === 'green' ? 'green' : color === 'yellow' ? 'yellow' : 'purple';
        const newCounts = { ...stashCounts, [key]: (stashCounts as any)[key] + 1 };
        setStashCounts(newCounts);
        await persistStash(newCounts);

        // emit stash change so UI elsewhere updates immediately
        try { DeviceEventEmitter.emit('stashUpdated', newCounts); } catch (err) { /* ignore */ }

        // update week tasks progress for this collected candy (await to ensure storage update)
        await advanceTaskForCandy(color, 1);
    };

    // HUD styles (absolute)
    const hudStyles = {
        topRow: {
            flexDirection: 'row',
            top: stageH * 0.02,
            left: 0,
            zIndex: 100,
            justifyContent: 'space-evenly',
            alignItems: 'center',
            right: 0,
            paddingHorizontal: stageW * 0.04,
            position: 'absolute',
            height: HUD_HEIGHT,
        },
        badge: {
            flexDirection: 'row',
            height: HUD_HEIGHT * 0.92,
            borderWidth: stageW * 0.004,
            backgroundColor: '#7C4DC4',
            alignItems: 'center',
            justifyContent: 'center',
            width: stageW * 0.31,
            borderColor: 'white',
            borderRadius: (HUD_HEIGHT * 0.92) / 2,
        },
        badgeImage: { width: HUD_HEIGHT * 0.5, height: HUD_HEIGHT * 0.5, marginRight: 6 },
        badgeText: { color: 'white', fontSize: HUD_HEIGHT * 0.38, fontFamily: candyFontsCanbe.bakeMontserratSemiBold }
    };

    return (
        <GameRootView style={{ flex: 1 }}>
            {/* absolute header */}
            <HeaderWithCandiesAmont candyCounts={stashCounts} styles={hudStyles} />

            {/* play area */}
            <GameRootView style={{ flex: 1, marginTop: 0 }}>
                {fallingPieces.map(p => {
                    const img = pieceAssets[p.color];
                    return (
                        <GameAnimated.View
                            key={p.id}
                            style={{
                                justifyContent: 'center',
                                left: p.x,
                                height: PIECE_SIZE,
                                width: PIECE_SIZE,
                                position: 'absolute',
                                alignItems: 'center',
                                transform: [{ translateY: p.yAnim }],
                            }}
                            pointerEvents="box-none"
                        >
                            <GameTouch activeOpacity={0.8} onPress={() => catchPiece(p.id, p.color)} style={{ width: PIECE_SIZE, height: PIECE_SIZE, alignItems: 'center', justifyContent: 'center' }}>
                                <GameImage source={img} style={{ width: PIECE_SIZE, height: PIECE_SIZE }} resizeMode="contain" />
                            </GameTouch>
                        </GameAnimated.View>
                    );
                })}
            </GameRootView>
        </GameRootView>
    );
}