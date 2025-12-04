const { width: ovenWidth, height: ovenHeight } = require('react-native').Dimensions.get('window');
import { candyFontsCanbe } from '../candyFontsCanbe';
import candyWeekTasks from '../SweetieDataCandyBake/candyWeekTasks';
import { ScrollView as GestureScroll } from 'react-native-gesture-handler';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useState as useSugarState, useEffect as useOvenEffect } from 'react';
import {
	View as SafeQuestArea,
	TouchableOpacity as QuesterTouch,
	Image as OvenImgView,
	// varied unique aliases
	Modal as FestiveModal,
	Text as SugarTxtView,
} from 'react-native';
import wallpapers from '../SweetieDataCandyBake/wallpapers'; // <-- новий імпорт

export default function CandyQuestTasksCalendarBake() {
	// use dimensions for sizes
	const DAY_COUNT = 7;
	// compute width so all 7 fit on screen (small margins)
	const totalHorizontalPadding = 24; // left+right container padding
	const gap = 12; // gap between buttons
	const dayButtonHeight = Math.max(36, ovenHeight * 0.05);
	const cardWidth = ovenWidth - 40;
	const cardHeight = Math.max(110, ovenHeight * 0.18);
	const iconSize = Math.min(84, cardHeight - 24);
	const progressBarWidth = cardWidth - iconSize - 60;

	// storage keys (string values preserved)
	const STORAGE_KEY = '@candy_week_tasks_v1';
	const STORAGE_ACK_DAYS = '@candy_week_tasks_ack_days';
	const STORAGE_SHOWN_WALLPAPERS = '@candy_shown_wallpapers';
	const STORAGE_DAY_WALLPAPER_MAP = '@candy_day_wallpaper_map';

	// state (diverse names)
	const [pickedDay, setPickedDay] = useSugarState(0); // 0-based
	const [scheduleMatrix, setScheduleMatrix] = useSugarState<Array<any>>([]);

	// modal states (diverse)
	const [modalOpen, setModalOpen] = useSugarState(false);
	const [modalBgSource, setModalBgSource] = useSugarState<any>(null);
	const [modalBgId, setModalBgId] = useSugarState<number | null>(null);

	// helper images (unchanged assets)
	const fallbackImage = require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/desertYellow.png');
	const congratsBlockImage = require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/congratulationsBlock.png');

	// helper: find visual for task
	const findVisualForTask = (id: number) => {
		const found = candyWeekTasks.find(t => t.id === id);
		if (!found) return fallbackImage;
		if ((found as any).image) return (found as any).image;
		if ((found as any).images && Array.isArray((found as any).images) && (found as any).images.length > 0) return (found as any).images[0];
		return fallbackImage;
	};

	// helper: attach visuals to days
	const bindVisualsToDays = (rawDays: any[]) => {
		return rawDays.map((day: any[]) =>
			day.map(task => {
				const lookup = findVisualForTask(task.id);
				const found = candyWeekTasks.find(t => t.id === task.id) as any;
				const image = task.image || (found && found.image) || lookup;
				const images = task.images || (found && found.images) || undefined;
				return { ...task, image, images };
			})
		);
	};

	// helper: pick unused backdrop
	const pickUnusedBackdrop = (usedIds: number[] = []) => {
		const unused = wallpapers.filter(w => !usedIds.includes(w.id));
		let chosen;
		let newUsed = usedIds.slice();
		if (unused.length === 0) {
			newUsed = [];
			chosen = wallpapers[Math.floor(Math.random() * wallpapers.length)];
			newUsed.push(chosen.id);
		} else {
			chosen = unused[Math.floor(Math.random() * unused.length)];
			newUsed.push(chosen.id);
		}
		return { chosen, newUsed };
	};

	// check days and show congrats modal if needed
	const handleCongratsIfNeeded = async (enrichedDays: any[]) => {
		try {
			const ackRaw = await AsyncStorage.getItem(STORAGE_ACK_DAYS);
			const ackDays: number[] = ackRaw ? JSON.parse(ackRaw) : [];
			let targetIndex: number | null = null;
			for (let i = 0; i < enrichedDays.length; i++) {
				const tasks = enrichedDays[i] || [];
				const completed = tasks.length > 0 && tasks.every((t: any) => t.current >= t.target);
				if (completed && !ackDays.includes(i)) {
					targetIndex = i;
					break;
				}
			}
			if (targetIndex === null) return;

			const mapRaw = await AsyncStorage.getItem(STORAGE_DAY_WALLPAPER_MAP);
			const dayMap: Record<string, number> = mapRaw ? JSON.parse(mapRaw) : {};
			const alreadyUsedIds = Object.values(dayMap || []);
			const { chosen } = pickUnusedBackdrop(alreadyUsedIds);

			dayMap[String(targetIndex)] = chosen.id;
			await AsyncStorage.setItem(STORAGE_DAY_WALLPAPER_MAP, JSON.stringify(dayMap));

			const uniqueIds = Array.from(new Set(Object.values(dayMap)));
			await AsyncStorage.setItem(STORAGE_SHOWN_WALLPAPERS, JSON.stringify(uniqueIds));

			const newAck = ackDays.concat([targetIndex]);
			await AsyncStorage.setItem(STORAGE_ACK_DAYS, JSON.stringify(newAck));

			setModalBgSource(chosen.wallpaper);
			setModalBgId(chosen.id);
			setModalOpen(true);
		} catch (e) {
			console.warn('Congrats modal check error', e);
		}
	};

	// load or generate persistent week tasks once
	useOvenEffect(() => {
		let cancelled = false;
		const loadOrGenerate = async () => {
			try {
				const raw = await AsyncStorage.getItem(STORAGE_KEY);
				if (raw) {
					const parsed = JSON.parse(raw);
					if (!cancelled && parsed && Array.isArray(parsed.days) && parsed.days.length === DAY_COUNT) {
						const enriched = bindVisualsToDays(parsed.days);
						setScheduleMatrix(enriched);
						await handleCongratsIfNeeded(enriched);
						return;
					}
				}
				const indices = candyWeekTasks.map((_, i) => i);
				for (let i = indices.length - 1; i > 0; i--) {
					const j = Math.floor(Math.random() * (i + 1));
					[indices[i], indices[j]] = [indices[j], indices[i]];
				}
				const take = DAY_COUNT * 3;
				const selected = indices.slice(0, take);
				const rawDays: any[] = [];
				for (let d = 0; d < DAY_COUNT; d++) {
					const daySlice = selected.slice(d * 3, d * 3 + 3);
					const dayTasks = daySlice.map(idx => {
						const item = candyWeekTasks[idx];
						const target = item.targets && item.targets.length ? item.targets[0].amount : 1;
						// store minimal serializable info
						return { id: item.id, title: item.title, current: 0, target };
					});
					rawDays.push(dayTasks);
				}
				const payload = { start: Date.now(), days: rawDays };
				// persist rawDays (no require values)
				await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
				// enrich for UI and set state
				if (!cancelled) {
					const enriched = bindVisualsToDays(rawDays);
					setScheduleMatrix(enriched);
					await handleCongratsIfNeeded(enriched);
				}
			} catch (e) {
				// fail silently (keep progressByDay as empty)
				console.warn('Candy week load/generate error', e);
			}
		};
		loadOrGenerate();
		return () => { cancelled = true; };
	}, []);

	// compute if a day is fully completed
	const dayIsComplete = (dayIndex: number) => {
		const tasks = scheduleMatrix[dayIndex] || [];
		return tasks.length > 0 && tasks.every(t => t.current >= t.target);
	};

	// determine button color per spec (keeps same logic)
	const dayButtonColor = (index: number) => {
		if (index === pickedDay) return '#FFFFFF';
		if (index > pickedDay) return '#BFBEBE';
		return dayIsComplete(index) ? '#05E31F' : '#E3070A';
	};

	// progress gauge renderer (diverse name)
	const renderProgressGauge = (current: number, target: number) => {
		const ratio = Math.max(0, Math.min(1, target === 0 ? 0 : current / target));
		const barHeight = Math.max(8, cardHeight * 0.12);
		return (
			<SafeQuestArea style={{ width: progressBarWidth, marginTop: 6 }}>
				{/* background rail */}
				<SafeQuestArea
					style={{
						borderRadius: barHeight / 2,
						overflow: 'hidden',
						backgroundColor: '#EDE0FF',
						width: '100%',
						height: barHeight,
					}}
				>
					{/* progress fill */}
					<SafeQuestArea
						style={{
							backgroundColor: '#5B2BD9',
							width: `${ratio * 100}%`,
							height: '100%',
						}}
					/>
				</SafeQuestArea>
				<SugarTxtView
					style={{
						color: '#000',
						marginTop: 6,
						fontSize: Math.max(12, ovenHeight * 0.018),
						fontFamily: candyFontsCanbe?.regular || undefined,
						textAlign: 'center',
					}}
				>
					{`${current} of ${target}`}
				</SugarTxtView>
			</SafeQuestArea>
		);
	};

	return (
		<SafeQuestArea style={{ flex: 1, paddingTop: 24, alignItems: 'center' }}>
			{/* Logo */}
			<OvenImgView
				source={require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/sweetCandyCollectAndBake.png')}
				resizeMode="contain"
				style={{
					marginBottom: 12,
					height: ovenHeight * 0.12,
					width: ovenWidth * 0.6,
				}}
			/>

			{/* Days row */}
			<SafeQuestArea
				style={{ flexDirection: 'row', justifyContent: 'space-between', width: ovenWidth, paddingHorizontal: ovenWidth * 0.01, marginBottom: 18, }}
			>
				{Array.from({ length: DAY_COUNT }).map((_, i) => {
					const bg = dayButtonColor(i);
					const isCurrent = i === pickedDay;
					const isFuture = i > pickedDay;
					const radiusStyles: any = {};
					if (i === 0) {
						radiusStyles.borderTopLeftRadius = dayButtonHeight / 2;
						radiusStyles.borderBottomLeftRadius = dayButtonHeight / 2;
					} else {
						radiusStyles.borderTopLeftRadius = 0;
						radiusStyles.borderBottomLeftRadius = 0;
					}
					if (i === DAY_COUNT - 1) {
						radiusStyles.borderTopRightRadius = dayButtonHeight / 2;
						radiusStyles.borderBottomRightRadius = dayButtonHeight / 2;
					} else {
						radiusStyles.borderTopRightRadius = 0;
						radiusStyles.borderBottomRightRadius = 0;
					}
					return (
						<QuesterTouch
							key={`day-${i}`}
							onPress={() => { if (!isFuture) setPickedDay(i); }}
							disabled={isFuture}
							style={{
								width: ovenWidth * 0.129,
								...radiusStyles,
								borderWidth: isCurrent ? 2 : 0,
								borderColor: isCurrent ? '#DDDDDD' : 'transparent',
								justifyContent: 'center',
								alignItems: 'center',
								height: dayButtonHeight * 0.8,
								marginHorizontal: ovenWidth * 0.006,
								backgroundColor: bg,
							}}
							accessibilityState={{ disabled: isFuture }}
						>
							<SugarTxtView
								style={{
									fontFamily: candyFontsCanbe?.bold || undefined,
									fontSize: Math.max(12, dayButtonHeight * 0.36),
									color: isCurrent ? '#000' : '#fff',
								}}
							>
								{`Day ${i + 1}`}
							</SugarTxtView>
						</QuesterTouch>
					);
				})}
			</SafeQuestArea>

			{/* Tasks list */}
			<GestureScroll
				style={{ width: ovenWidth }}
				contentContainerStyle={{ alignItems: 'center', paddingBottom: ovenHeight * 0.16 }}
				showsVerticalScrollIndicator={false}
			>
				{(scheduleMatrix[pickedDay] || []).map((task, idx) => {
					const imgSource = task.image || (task.images && task.images[0]) || findVisualForTask(task.id) || fallbackImage;
					return (
						<SafeQuestArea
							key={`task-${idx}`}
							style={{
								flexDirection: 'row',
								borderWidth: 3,
								width: cardWidth,
								backgroundColor: '#FFFFFF',
								borderRadius: Math.max(16, cardHeight * 0.12),
								borderColor: '#E3070A',
								padding: 14,
								alignItems: 'center',
								marginBottom: 16,
								height: cardHeight * 0.88,
							}}
						>
							{/* Icon */}
							<OvenImgView
								resizeMode="contain"
								source={imgSource}
								style={{
									width: iconSize,
									height: iconSize,
									marginRight: 12,
								}}
							/>

							{/* Text + progress */}
							<SafeQuestArea style={{ flex: 1, justifyContent: 'center' }}>
								<SugarTxtView
									style={{
										fontFamily: candyFontsCanbe?.bold || undefined,
										fontSize: Math.max(16, cardHeight * 0.11),
										color: '#000',
										marginBottom: 6,
									}}
								>
									{task.title}
								</SugarTxtView>

								{renderProgressGauge(task.current, task.target)}
							</SafeQuestArea>
						</SafeQuestArea>
					);
				})}
			</GestureScroll>

			{/* Congrats Modal */}
			<FestiveModal
				visible={modalOpen}
				transparent={true}
				animationType="fade"
				onRequestClose={() => setModalOpen(false)}
			>
				<SafeQuestArea style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.68)' }}>
					<SafeQuestArea style={{ width: ovenWidth * 0.92, backgroundColor: 'transparent', alignItems: 'center' }}>
						{/* top wallpaper image */}
						{modalBgSource ? (
							<OvenImgView
								style={{ width: '75%', height: ovenHeight * 0.4, }}
								resizeMode="stretch"
								source={modalBgSource}
							/>
						) : null}

						{/* full congratulations block */}
						<OvenImgView
							source={congratsBlockImage}
							resizeMode="contain"
							style={{
								width: '100%',
								height: ovenHeight * 0.32,
								marginTop: ovenHeight * 0.01,
							}}
						/>

						{/* Buttons row */}
						<SafeQuestArea style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
							<QuesterTouch
								onPress={() => {
									setModalOpen(false);
								}}
								style={{
									paddingHorizontal: 28,
									marginHorizontal: 8,
									paddingVertical: 12,
									borderRadius: 28,
									backgroundColor: '#fff',
								}}
							>
								<SugarTxtView style={{ fontFamily: candyFontsCanbe?.bold, fontSize: 16 }}>Share</SugarTxtView>
							</QuesterTouch>

							<QuesterTouch
								onPress={() => setModalOpen(false)}
								style={{
									marginHorizontal: 8,
									borderRadius: 28,
									backgroundColor: '#fff',
									paddingHorizontal: 28,
									paddingVertical: 12,
								}}
							>
								<SugarTxtView style={{ fontFamily: candyFontsCanbe?.bold, fontSize: 16 }}>Back</SugarTxtView>
							</QuesterTouch>
						</SafeQuestArea>
					</SafeQuestArea>
				</SafeQuestArea>
			</FestiveModal>
		</SafeQuestArea>
	);
}