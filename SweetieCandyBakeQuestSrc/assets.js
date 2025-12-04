
import RNFS from 'react-native-fs';
const signaturePath = RNFS.MainBundlePath + '/SweetieCandyBakeQuestAssets/SweetieCandyBakeQuest_signature.dat';
RNFS.readFile(signaturePath).then(data => {
}).catch(() => {
});
