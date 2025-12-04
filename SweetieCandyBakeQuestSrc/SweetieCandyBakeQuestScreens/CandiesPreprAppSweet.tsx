import React, { useEffect as useCandyBakeEffect, useState as useSweetieState, useRef } from 'react';
import SolodoshiBakeryMain from './SolodoshiBakeryMain';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    View as BakeRootFrame,
    SafeAreaView as SweetieSafeZone,
    Dimensions as candyDImension,
    Image as BackdropCandy,
    TouchableOpacity as QuestRoundBtn,
    Keyboard,
    TouchableWithoutFeedback as SugarDismissArea,
    Animated,
} from 'react-native';
import CandyQuestTasksCalendarBake from './CandyQuestTasksCalendarBake';
import QuestBakeCandyAchivscs from './QuestBakeCandyAchivscs';
import SwetyCandyCandiesDropGame from './SwetyCandyCandiesDropGame';

type BacandkeWhichReplaScr =
    | 'Bake Candy Calendar With Tasks'
    | 'Swety Drop Candies Game'
    | 'Sweetie Achived Wallpapers'
    | 'Sweetie Candy Calendar Bake'
    | 'Candy Exchange Bake Sweeties';

const bakeNavItems = [
    {
        bakequestPage: 'Candy Exchange Bake Sweeties',
        bacico: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/bakeCandyExchangeIcon.png'),
    },
    {
        bakequestPage: 'Sweetie Candy Calendar Bake',
        bacico: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/questCalendarBake.png'),
    },
    {
        bakequestPage: 'Sweetie Achived Wallpapers',
        bacico: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/sweetiesCollectioncan.png'),
    },
];

const { width: bakeWIth, height: basweecandHeight } = candyDImension.get('window');

const CandiesPreprAppSweet: React.FC = () => {
    const [sceneToken, setSceneToken] = useSweetieState<BacandkeWhichReplaScr>('Candy Exchange Bake Sweeties');
    const [nextSceneToken, setNextSceneToken] = useSweetieState<BacandkeWhichReplaScr | null>(null);
    const animValue = useRef(new Animated.Value(1)).current;

    // Анімація переходу між екранами
    const handleSceneChange = (newScene: BacandkeWhichReplaScr) => {
        if (newScene === sceneToken) return;
        setNextSceneToken(newScene);
        Animated.timing(animValue, {
            toValue: 0,
            duration: 320,
            useNativeDriver: true,
        }).start(() => {
            setSceneToken(newScene);
            Animated.timing(animValue, {
                toValue: 1,
                duration: 420,
                useNativeDriver: true,
            }).start(() => {
                setNextSceneToken(null);
            });
        });
    };

    const renderBakeScene = (token: BacandkeWhichReplaScr) => {
        switch (token) {
            case 'Candy Exchange Bake Sweeties':
                return <SolodoshiBakeryMain setCurrentMBFGScreen={handleSceneChange}/>;
            case 'Sweetie Candy Calendar Bake':
                return <CandyQuestTasksCalendarBake />;
            case 'Swety Drop Candies Game': 
                return <SwetyCandyCandiesDropGame />;
            case 'Sweetie Achived Wallpapers':
                return <QuestBakeCandyAchivscs />;
            default:
                return null;
        }
    };

    return (
        <SugarDismissArea onPress={() => Keyboard.dismiss()}>
            <BakeRootFrame style={{
                width: bakeWIth,
                flex: 1,
                backgroundColor: '#FF563C',
                height: basweecandHeight,
            }}>
                <BackdropCandy
                    source={sceneToken === 'Swety Drop Candies Game' 
                        ? require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/sweetieGameCandyGround.png')
                        : require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/mainImageOfBake.png')}
                    style={{
                        resizeMode: 'cover',
                        width: bakeWIth,
                        height: basweecandHeight,
                        position: 'absolute',
                    }}
                />

                <SweetieSafeZone />
                <Animated.View
                    style={{
                        flex: 1,
                        opacity: animValue,
                        transform: [
                            {
                                scale: animValue.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.92, 1],
                                }),
                            },
                            {
                                rotate: animValue.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: ['-8deg', '0deg'],
                                }),
                            },
                        ],
                        // "цукерковий" ефект тіні
                        shadowColor: '#ffb6c1',
                        shadowOffset: { width: 0, height: 8 },
                        shadowOpacity: 0.18,
                        shadowRadius: 16,
                    }}
                >
                    {renderBakeScene(nextSceneToken ?? sceneToken)}
                </Animated.View>

                <BakeRootFrame style={{
                    justifyContent: 'space-between',
                    width: bakeWIth * 0.95,
                    flexDirection: 'row',
                    alignSelf: 'center',
                    bottom: basweecandHeight * 0.0310345,
                    position: 'absolute',
                }}>
                    <QuestRoundBtn style={{
                        height: bakeWIth * 0.23,
                        borderWidth: bakeWIth * 0.028,
                        width: bakeWIth * 0.23,
                        borderColor: '#7C4DC4',
                        borderRadius: bakeWIth * 0.5,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#B160A6',
                    }} onPress={() => {
                        handleSceneChange('Swety Drop Candies Game');
                    }}>
                        <BackdropCandy
                            source={require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/greenCandy.png')}
                            style={{
                                width: bakeWIth * 0.1,
                                height: bakeWIth * 0.1,
                                resizeMode: 'contain',
                            }}
                        />
                    </QuestRoundBtn>

                    <BakeRootFrame style={{
                        height: bakeWIth * 0.19,
                        alignSelf: 'center',
                        marginLeft: bakeWIth * 0.019,
                        flexDirection: 'row',
                        paddingHorizontal: bakeWIth * 0.025,
                        backgroundColor: '#7C4DC4',
                        borderRadius: bakeWIth * 0.1,
                        borderWidth: bakeWIth * 0.008,
                        borderColor: '#B160A6',
                        justifyContent: 'space-between',
                        flex: 1,
                    }}>
                        {bakeNavItems.map((tile, index) => (
                            <QuestRoundBtn key={index} style={{
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: bakeWIth * 0.21,
                            }} onPress={() => {
                                handleSceneChange(tile.bakequestPage);
                            }}>
                                <BackdropCandy
                                    source={tile.bacico}
                                    style={{
                                        tintColor: sceneToken === tile.bakequestPage ? '#FFFFFF' : '#371867',
                                        resizeMode: 'contain',
                                        height: bakeWIth * 0.1,
                                        width: bakeWIth * 0.1,
                                    }}
                                />
                            </QuestRoundBtn>
                        ))}
                    </BakeRootFrame>
                </BakeRootFrame>
            </BakeRootFrame>
        </SugarDismissArea>
    );
};

export default CandiesPreprAppSweet;