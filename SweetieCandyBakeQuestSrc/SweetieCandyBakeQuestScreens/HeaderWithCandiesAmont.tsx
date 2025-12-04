import React from 'react';
import { View, Image, Text } from 'react-native';

interface Counts {
    yellow: number;
    purple: number;
    green: number;
}
interface Props {
    candyCounts: Counts;
    styles: {
        badgeText: any;
        badgeImage: any;
        topRow: any;
        badge: any;
    };
}

export default function HeaderWithCandiesAmont({ candyCounts, styles }: Props) {
    // header owns these image assets now
    const candyImages = {
        green: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/greenCandy.png'),
        yellow: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/yellowBakeCandy.png'),
        purple: require('../SweetieCandyBakeQuestAssets/SweetieCandyBakeQuestImages/purpleCandyBake.png'),
    };

    return (
        <View style={styles.topRow}>
            {/* green */}
            <View style={styles.badge}>
                <Image source={candyImages.green} resizeMode="contain" style={styles.badgeImage} />
                <Text style={styles.badgeText}>{String(candyCounts.green || 0).padStart(3, '0')}</Text>
            </View>

            {/* yellow */}
            <View style={styles.badge}>
                <Image source={candyImages.yellow} resizeMode="contain" style={styles.badgeImage} />
                <Text style={styles.badgeText}>{String(candyCounts.yellow || 0).padStart(3, '0')}</Text>
            </View>

            {/* purple */}
            <View style={styles.badge}>
                <Image source={candyImages.purple} resizeMode="contain" style={styles.badgeImage} />
                <Text style={styles.badgeText}>{String(candyCounts.purple || 0).padStart(3, '0')}</Text>
            </View>
        </View>
    );
}
