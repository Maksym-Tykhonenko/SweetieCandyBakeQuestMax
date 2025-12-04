import LoadAppSweetAnim from '../SweetieCandyBakeQuestComponents/LoadAppSweetAnim';
const BAKE_STORAGE_BKSC_KEY = 'bake-quest-7842-543-24123-storage-key';
import AsyncStorage from '@react-native-async-storage/async-storage';
const FIRST_QUESTCANDYBAKE_RUN_FLAG_KEY = 'is-7329-123-5435-cake-firstly-start'; // kept string value
import React, { useEffect as useSweetLaunchEffect, useRef } from 'react';
import { useNavigation as useSweetNavigator } from '@react-navigation/native';
import {
    Dimensions as LaunchDimensions,
    Image as LaunchLogoImage,
    View as BakeLaunchRoot,
    Alert,
    Animated,
    Easing
} from 'react-native';

const SweetieCandyBakeQuestLoading: React.FC = () => {
    const { width: launchWidth, height: launchHeight } = LaunchDimensions.get('window');
    const sweetNavigator = useSweetNavigator();

    // Animation refs
    const candyAnim = useRef(new Animated.Value(0)).current;
    const bounceAnim = useRef(new Animated.Value(0)).current;

    useSweetLaunchEffect(() => {
        // AsyncStorage.clear()
        // setTimeout(() => {
        //     Alert.alert('Something went wrong', 'If the app fails to load, please press "OK" to reload app.',
        //         [{ text: 'OK', onPress: () => { reload() } }]
        //     );
        // }, 4000); //suppress warning about async in useEffect
        let shouldShowOnboarding = false;
        const initLaunchSequence = async () => {
            try {
                const [firstRunValue, profileMoodValue] = await Promise.all([
                    AsyncStorage.getItem(FIRST_QUESTCANDYBAKE_RUN_FLAG_KEY),
                    AsyncStorage.getItem(BAKE_STORAGE_BKSC_KEY),
                ]);

                if (!firstRunValue && !profileMoodValue) {
                    shouldShowOnboarding = true;
                    await AsyncStorage.setItem(FIRST_QUESTCANDYBAKE_RUN_FLAG_KEY, 'true');
                }
            } catch (err) {
                if (__DEV__) console.warn('SweetieCandyBakeQuestLoading:init', err);
            }
        };

        // Анімація: один оберт + підстрибування, потім пауза і перехід
        Animated.parallel([
            Animated.timing(candyAnim, {
                toValue: 1,
                duration: 3000,
                easing: Easing.inOut(Easing.linear),
                useNativeDriver: true,
            }),
            Animated.sequence([
                Animated.timing(bounceAnim, {
                    toValue: -20,
                    duration: 600,
                    easing: Easing.inOut(Easing.quad),
                    useNativeDriver: true,
                }),
                Animated.timing(bounceAnim, {
                    toValue: 0,
                    duration: 600,
                    easing: Easing.inOut(Easing.quad),
                    useNativeDriver: true,
                }),
            ]),
        ]).start(() => {
            // Після завершення анімації чекаємо 1 секунду і переходимо
            setTimeout(() => {
                sweetNavigator.replace(
                    shouldShowOnboarding
                        ? 'SweetieCandyBakeQuestOnboarding'
                        : 'CandiesPreprAppSweet'
                );
            }, 1000);
        });

        initLaunchSequence();
    }, [sweetNavigator, launchWidth]);

    return (
        <BakeLaunchRoot style={{
            justifyContent: 'center',
            height: launchHeight,
            alignItems: 'center',
            flex: 1,
            width: launchWidth,
        }}>

            <LaunchLogoImage
                style={{
                    height: launchHeight,
                    width: launchWidth,
                    resizeMode: 'cover',
                    position: 'absolute',
                }}
                source={require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/mainImageOfBake.png')}
            />

            <Animated.Image
                source={require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/sweetCandyCollectAndBake.png')}
                style={{
                    height: launchWidth * 0.91,
                    width: launchWidth * 0.91,
                    resizeMode: 'contain',
                    transform: [
                        {
                            rotate: candyAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: ['0deg', '360deg'],
                            }),
                        },
                        {
                            translateY: bounceAnim,
                        },
                        {
                            scale: bounceAnim.interpolate({
                                inputRange: [-20, 0],
                                outputRange: [1.08, 1],
                            }),
                        },
                    ],
                    shadowColor: '#ffb6c1',
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.3,
                    shadowRadius: 16,
                }}
            />

            <BakeLaunchRoot style={{
                zIndex: 10,
                alignSelf: 'center',
                marginLeft: launchWidth * 0.0,
                bottom: launchHeight * 0.07,
                position: 'absolute',
            }}>
                <LoadAppSweetAnim />
            </BakeLaunchRoot>
        </BakeLaunchRoot>
    );
};
export default SweetieCandyBakeQuestLoading;