import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useState as useBakeState, useEffect as useBakeEffect } from 'react';
const { width: ovenWidth, height: ovenHeight } = require('react-native').Dimensions.get('window');
import { candyFontsCanbe } from '../candyFontsCanbe';
import {
	TouchableOpacity as BakePress,
	Animated as BakeAnimated,
	View as PantryShelf,
	Text as SweetText,
	// unique aliases for UI primitives
	Image as OvenImage,
} from 'react-native';
import HeaderWithCandiesAmont from './HeaderWithCandiesAmont';

interface SolodoshiBakeryMainProps {
	setCurrentMBFGScreen: (screen: string) => void;
}
export default function SolodoshiBakeryMain({ setCurrentMBFGScreen }: SolodoshiBakeryMainProps) {
	// candy counts state (renamed)
	const [pantryCandies, setPantryCandies] = useBakeState({ green: 0, yellow: 0, purple: 0 });
	// pastry/dessert counts
	const [pantryDesserts, setPantryDesserts] = useBakeState({ green: 0, yellow: 0, purple: 0 });
	// selected pastry index
	const [activePastryIndex, setActivePastryIndex] = useBakeState(1); // default to middle

	// replace these requires with your actual image asset paths
	const candyImages = {
		green: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/greenCandy.png'),
		yellow: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/yellowBakeCandy.png'),
		purple: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/purpleCandyBake.png'),
	};
	const dessertImages = {
		green: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/greenDesert.png'),
		yellow: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/desertYellow.png'),
		purple: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/purpleDesertImage.png'),
	};
	// new: arrow assets
	const arrowImages = {
		left: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/ArrowLeftWithWall.png'),
		right: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/rightWithWall.png'),
	};

	const pastryTitles = ['Swety Spiral Roll', 'Swety Caramel Pillow Pie', 'Swety Love Soufflé'];
	const candyKeys = ['greenCandy', 'yellowCandy', 'purpleCandy'];
	const dessertKeys = ['greenDessert', 'yellowDessert', 'purpleDessert'];

	// load counts from AsyncStorage (uses same keys)
	useBakeEffect(() => {
		(async () => {
			try {
				const keys = candyKeys.concat(dessertKeys);
				const pairs = await AsyncStorage.multiGet(keys);
				const map: any = {};
				pairs.forEach(([k, v]) => map[k] = v);
				setPantryCandies({
					green: parseInt(map['greenCandy'] || '0', 10) || 0,
					yellow: parseInt(map['yellowCandy'] || '0', 10) || 0,
					purple: parseInt(map['purpleCandy'] || '0', 10) || 0,
				});
				setPantryDesserts({
					green: parseInt(map['greenDessert'] || '0', 10) || 0,
					yellow: parseInt(map['yellowDessert'] || '0', 10) || 0,
					purple: parseInt(map['purpleDessert'] || '0', 10) || 0,
				});
			} catch (e) {
				// ignore read errors
			}
		})();
	}, []);

	// helper to persist counts
	const persistCounts = async (newCandies: any, newDesserts: any) => {
		try {
			await AsyncStorage.multiSet([
				['greenCandy', String(newCandies.green)],
				['yellowCandy', String(newCandies.yellow)],
				['purpleCandy', String(newCandies.purple)],
				['greenDessert', String(newDesserts.green)],
				['yellowDessert', String(newDesserts.yellow)],
				['purpleDessert', String(newDesserts.purple)],
			]);
		} catch (e) {
			// ignore write errors
		}
	};

	const TASK_STORAGE = '@candy_week_tasks_v1';

	// update week tasks when pastry is created (renamed)
	const advanceWeekTasksForPastry = async (pastryIdentifier: string, amount = 1) => {
		try {
			const raw = await AsyncStorage.getItem(TASK_STORAGE);
			if (!raw) return;
			const parsed = JSON.parse(raw);
			if (!parsed || !Array.isArray(parsed.days)) return;
			let changed = false;
			const needle = String(pastryIdentifier || '').toLowerCase();
			parsed.days = parsed.days.map((day: any[]) =>
				day.map((t: any) => {
					const title = String(t.title || '').toLowerCase();
					// match by dessert name or common dessert words
					if (
						(needle && title.includes(needle)) ||
						title.includes('dessert') ||
						title.includes('desert') ||
						title.includes('create') ||
						title.includes('make') ||
						title.includes('bake') ||
						title.includes('roll') ||
						title.includes('soufflé') ||
						title.includes('pillow')
					) {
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
			if (changed) await AsyncStorage.setItem(TASK_STORAGE, JSON.stringify(parsed));
		} catch (e) {
			// ignore
		}
	};

	// convert 10 candies -> 1 pastry for selected flavor
	const convertCandiesToPastry = async () => {
		const idx = activePastryIndex;
		const key = ['green', 'yellow', 'purple'][idx] as 'green' | 'yellow' | 'purple';
		if (pantryCandies[key] >= 10) {
			const newCandies = { ...pantryCandies, [key]: pantryCandies[key] - 10 };
			const newDesserts = { ...pantryDesserts, [key]: (pantryDesserts[key] || 0) + 1 };
			setPantryCandies(newCandies);
			setPantryDesserts(newDesserts);
			await persistCounts(newCandies, newDesserts);

			await advanceWeekTasksForPastry(pastryTitles[activePastryIndex], 1);
		} else {
			// not enough candies — UX: show alert
			triggerPastryAlert();
		}
	};

	// alert state (renamed)
	const [alertVisible, setAlertVisible] = useBakeState(false);
	const alertAnim = React.useRef(new BakeAnimated.Value(0)).current;

	const triggerPastryAlert = () => {
		setAlertVisible(true);
		alertAnim.setValue(0);
		BakeAnimated.sequence([
			BakeAnimated.timing(alertAnim, { toValue: 1, duration: 320, useNativeDriver: true }),
			BakeAnimated.delay(1200),
			BakeAnimated.timing(alertAnim, { toValue: 0, duration: 240, useNativeDriver: true })
		]).start(() => setAlertVisible(false));
	};

	// create pastry (renamed)
	const bakePastry = async () => {
		const idx = activePastryIndex;
		const key = ['green', 'yellow', 'purple'][idx] as 'green' | 'yellow' | 'purple';

		if ((pantryCandies[key] || 0) >= 10) {
			const newCandies = { ...pantryCandies, [key]: pantryCandies[key] - 10 };
			const newDesserts = { ...pantryDesserts, [key]: (pantryDesserts[key] || 0) + 1 };
			setPantryCandies(newCandies);
			setPantryDesserts(newDesserts);
			await persistCounts(newCandies, newDesserts);
			await advanceWeekTasksForPastry(pastryTitles[activePastryIndex], 1);

			// append history with createdAt
			const histKey = `${key}DessertHistory`;
			try {
				const raw = await AsyncStorage.getItem(histKey);
				const arr = raw ? JSON.parse(raw) : [];
				arr.push({ createdAt: new Date().toISOString() });
				await AsyncStorage.setItem(histKey, JSON.stringify(arr));
			} catch (e) {
				// ignore history write error
			}
		} else {
			triggerPastryAlert();
		}
	};

	const cycleLeft = () => setActivePastryIndex((s: number) => (s + 3 - 1) % 3);
	const cycleRight = () => setActivePastryIndex((s: number) => (s + 1) % 3);

	// sizes adapted to ovenWidth/ovenHeight
	const topBadgeW = ovenWidth * 0.31;
	const topBadgeH = ovenHeight * 0.058;
	const dessertSize = Math.min(ovenWidth * 0.7, ovenHeight * 0.44);
	const arrowBox = Math.min(ovenWidth * 0.12, ovenHeight * 0.09);
	const arrowInner = arrowBox * 0.54;
	const candyBoxW = ovenWidth * 0.33;
	const candyBoxH = ovenHeight * 0.076;
	const panelPadding = ovenWidth * 0.05;
	const cornerRadius = ovenWidth * 0.045;

	// styles (updated variable names)
	const styles = {
		container: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', paddingTop: ovenHeight * 0.03 },

		topRow: { flexDirection: 'row', width: ovenWidth, justifyContent: 'space-evenly', marginBottom: ovenHeight * 0.02 },
		badge: {
			width: topBadgeW, height: topBadgeH, borderRadius: topBadgeH / 2,
			backgroundColor: '#7C4DC4', alignItems: 'center', justifyContent: 'center',
			borderWidth: ovenWidth * 0.004, borderColor: 'white', flexDirection: 'row'
		},
		badgeImage: { width: topBadgeH * 0.5, height: topBadgeH * 0.5, marginRight: 6 },
		badgeText: { color: 'white', fontSize: topBadgeH * 0.38, fontFamily: candyFontsCanbe.bakeMontserratSemiBold },

		centerWrapper: { width: ovenWidth * 0.91, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: ovenHeight * 0.02 },
		arrowButton: { width: arrowBox, height: arrowBox, backgroundColor: 'white', borderRadius: ovenWidth * 0.04, alignItems: 'center', justifyContent: 'center', elevation: 4 },
		arrowImage: { width: arrowInner, height: arrowInner },

		arrowContainerLeft: { width: arrowBox, alignItems: 'flex-start' },
		arrowContainerRight: { width: arrowBox, alignItems: 'flex-end' },

		dessertImage: { width: dessertSize * 0.8, height: dessertSize * 0.8 },

		titleText: { fontSize: ovenWidth * 0.07, color: '#ffffff', fontWeight: '700', marginBottom: ovenHeight * 0.02 },

		panel: {
			width: ovenWidth * 0.92,
			borderRadius: cornerRadius,
			padding: panelPadding,
			borderWidth: ovenWidth * 0.012,
			borderColor: '#ffccd6',
			alignItems: 'center',
			justifyContent: 'center'
		},
		headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: ovenHeight * 0.02 },
		headerCandyImage: { width: ovenWidth * 0.066, height: ovenWidth * 0.066, marginRight: 8 },
		headerText: { color: '#ffffff', fontSize: ovenWidth * 0.042, fontWeight: '600' },
		headerDessertImage: { width: ovenWidth * 0.09, height: ovenWidth * 0.09, marginLeft: 8 },

		conversionRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', alignItems: 'center' },
		candyBox: {
			width: candyBoxW, height: candyBoxH, backgroundColor: '#fff', borderRadius: candyBoxH * 0.36,
			flexDirection: 'row', alignItems: 'center', paddingHorizontal: candyBoxH * 0.24
		},
		candyImage: { width: candyBoxH * 0.5, height: candyBoxH * 0.5, marginRight: 12 },
		candyCountText: { fontSize: candyBoxH * 0.30, color: '#111', fontFamily: candyFontsCanbe.bakeMontserratBold },

		convertButton: { width: candyBoxH, height: candyBoxH, alignItems: 'center', justifyContent: 'center' },

		dessertBox: {
			width: candyBoxW, height: candyBoxH, backgroundColor: '#fff', borderRadius: candyBoxH * 0.36,
			flexDirection: 'row', alignItems: 'center', paddingHorizontal: candyBoxH * 0.25, justifyContent: 'flex-start'
		},
		dessertCountText: { fontSize: candyBoxH * 0.30, color: '#111', marginLeft: 10, fontFamily: candyFontsCanbe.bakeMontserratSemiBold },
		dessertBoxImage: { width: candyBoxH * 0.5, height: candyBoxH * 0.5 },

		// create button
		createButtonWrapper: { marginTop: ovenHeight * 0.024, alignItems: 'center', width: '100%' },
		createButton: {
			shadowOpacity: 0.08,
			backgroundColor: '#ffffff',
			width: ovenWidth * 0.43,
			borderRadius: ovenWidth * 0.05,
			elevation: 4,
			alignItems: 'center',
			shadowColor: '#000',
			shadowRadius: 6,
			height: ovenHeight * 0.0590234,
			justifyContent: 'center',
		},
		createButtonText: { fontSize: ovenWidth * 0.045, color: '#111', fontFamily: candyFontsCanbe.bakeMontserratSemiBold },

		// animated alert
		alertContainer: {
			justifyContent: 'center',
			left: 0, right: 0,
			pointerEvents: 'box-none',
			bottom: ovenHeight * 0.22,
			alignItems: 'center',
			position: 'absolute',
		},
		alertBox: {
			justifyContent: 'center',
			backgroundColor: '#FF6B6B',
			paddingVertical: ovenHeight * 0.015,
			borderRadius: ovenWidth * 0.03,
			minWidth: ovenWidth * 0.5,
			alignItems: 'center',
			paddingHorizontal: ovenWidth * 0.06,
		},
		alertText: { color: 'white', fontSize: ovenWidth * 0.04, fontFamily: candyFontsCanbe.bakeMontserratSemiBold }
	};

	return (
		<PantryShelf style={styles.container}>
			{/* top row: three captured candies (moved to separate component) */}
			<HeaderWithCandiesAmont
				candyCounts={pantryCandies}
				styles={{
					badgeText: styles.badgeText,
					badgeImage: styles.badgeImage,
					badge: styles.badge,
					topRow: styles.topRow,
				}}
			/>

			{/* central dessert with arrows */}
			<PantryShelf style={styles.centerWrapper}>
				<PantryShelf style={styles.arrowContainerLeft}>
					<BakePress onPress={cycleLeft} style={styles.arrowButton}>
						<OvenImage source={arrowImages.left} resizeMode="contain" style={styles.arrowImage} />
					</BakePress>
				</PantryShelf>

				<OvenImage source={dessertImages[['green', 'yellow', 'purple'][activePastryIndex] as keyof typeof dessertImages]} resizeMode="contain" style={styles.dessertImage} />

				<PantryShelf style={styles.arrowContainerRight}>
					<BakePress onPress={cycleRight} style={styles.arrowButton}>
						<OvenImage source={arrowImages.right} resizeMode="contain" style={styles.arrowImage} />
					</BakePress>
				</PantryShelf>
			</PantryShelf>

			{/* title */}
			<SweetText style={styles.titleText}>
				{pastryTitles[activePastryIndex]}
			</SweetText>

			{/* conversion panel */}
			<PantryShelf style={styles.panel}>
				{/* header */}
				<PantryShelf style={styles.headerRow}>
					<OvenImage source={candyImages[['green', 'yellow', 'purple'][activePastryIndex] as keyof typeof candyImages]} style={styles.headerCandyImage} resizeMode="contain" />
					<SweetText style={styles.headerText}>10 =</SweetText>
					<OvenImage source={dessertImages[['green', 'yellow', 'purple'][activePastryIndex] as keyof typeof dessertImages]} style={styles.headerDessertImage} resizeMode="contain" />
				</PantryShelf>

				{/* conversion row */}
				<PantryShelf style={styles.conversionRow}>
					{/* left: candy box */}
					<PantryShelf style={styles.candyBox}>
						<OvenImage source={candyImages[['green', 'yellow', 'purple'][activePastryIndex] as keyof typeof candyImages]} style={styles.candyImage} resizeMode='contain' />
						<SweetText style={styles.candyCountText}>{pantryCandies[['green', 'yellow', 'purple'][activePastryIndex] as keyof typeof pantryCandies] || 0}</SweetText>
					</PantryShelf>

					{/* middle: convert button */}
					<BakePress onPress={convertCandiesToPastry} style={styles.convertButton}>
						<SweetText style={{ fontSize: candyBoxH * 0.7, color: 'white' }}>{"\u21bb"}</SweetText>
					</BakePress>

					{/* right: dessert box */}
					<PantryShelf style={styles.dessertBox}>
						<OvenImage source={dessertImages[['green', 'yellow', 'purple'][activePastryIndex] as keyof typeof dessertImages]} style={styles.dessertBoxImage} resizeMode='contain' />
						<SweetText style={styles.dessertCountText}>
							{pantryDesserts[['green', 'yellow', 'purple'][activePastryIndex] as keyof typeof pantryDesserts] || 0}
						</SweetText>
					</PantryShelf>
				</PantryShelf>

				{/* create button */}
				<PantryShelf style={styles.createButtonWrapper}>
					<BakePress onPress={bakePastry} style={styles.createButton}>
						<SweetText style={styles.createButtonText}>Create</SweetText>
					</BakePress>
				</PantryShelf>
			</PantryShelf>

			{/* animated insufficient-candy alert */}
			{alertVisible && (
				<PantryShelf style={styles.alertContainer} pointerEvents="box-none">
					<BakeAnimated.View
						style={{
							transform: [
								{ translateY: alertAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }
							],
							opacity: alertAnim
						}}
					>
						<PantryShelf style={styles.alertBox}>
							<SweetText style={styles.alertText}>Not enough candies</SweetText>
						</PantryShelf>
					</BakeAnimated.View>
				</PantryShelf>
			)}

		</PantryShelf>
	);
}