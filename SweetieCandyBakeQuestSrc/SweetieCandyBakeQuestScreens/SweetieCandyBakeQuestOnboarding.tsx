import candyBakeSweetObnodr from '../SweetieDataCandyBake/candyBakeSweetObnodr'
import { candyFontsCanbe } from '../candyFontsCanbe';
import { useNavigation as useBakeNavigation } from '@react-navigation/native';
import React, { useState as useOnbState } from 'react';
import {
    Text as OnbTextLabel,
    useWindowDimensions as useSCBWindow,
    TouchableOpacity as OnbNextTrigger,
    Image as OnbSlideImage,
    View as OnbViewContainer,
    // unique aliases for onboarding screen
} from 'react-native';

const SweetieCandyBakeQuestOnboarding: React.FC = () => {
    const { width: wndW, height: wndH } = useSCBWindow();
    const scbNavigator = useBakeNavigation();
    const [canonbdyIndex, setOnbIndex] = useOnbState(0);

    const advanceOnbStep = () => {
        const last = candyBakeSweetObnodr.length - 1;
        if (canonbdyIndex < last) {
            setOnbIndex(prev => prev + 1);
        } else {
            scbNavigator.replace?.('CandiesPreprAppSweet');
        }
    };

    return (
        <OnbViewContainer style={{height: wndH,alignItems: 'center',width: wndW,flex: 1,}}>
            <OnbSlideImage style={{ width: wndW, height: wndH }}
                resizeMode="cover"
                source={candyBakeSweetObnodr[canonbdyIndex].qyestSLide}
            />

            <OnbNextTrigger
                onPress={advanceOnbStep}
                style={{
                    width: wndW * 0.5,
                    backgroundColor: 'white',
                    bottom: wndH * 0.0480543,
                    alignSelf: 'center',
                    alignItems: 'center',
                    position: 'absolute',
                    justifyContent: 'center',
                    height: wndH * 0.07,
                    borderRadius: wndH * 0.028,
                }}
                activeOpacity={0.8}
            >
                <OnbTextLabel style={{
                    fontFamily: candyFontsCanbe.bakeMontserratSemiBold,
                    textAlign: 'center',
                    color: 'black',
                    fontSize: wndW * 0.053,
                }}>
                    {canonbdyIndex === 0 ? 'Okay' : canonbdyIndex === 1 ? 'Next' : 'Start'}
                </OnbTextLabel>
            </OnbNextTrigger>
        </OnbViewContainer>
    );
};

export default SweetieCandyBakeQuestOnboarding;
