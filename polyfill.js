// Loaded first by index.js (same layout as the official solana-mobile Expo template).
// Polyfills needed by @solana/web3.js and Mobile Wallet Adapter on React Native.
import 'react-native-get-random-values'
import { Buffer } from 'buffer'

globalThis.Buffer = globalThis.Buffer || Buffer
