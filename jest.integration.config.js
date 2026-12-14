/**
 * Jest config for integration tests that talk to the real Supabase database.
 *
 * Not the jest-expo preset: that installs Expo's native `fetch`, which is only
 * a stub under Jest, so no request ever reaches the network. These tests run
 * in plain Node with Node's real fetch, and only borrow Expo's Babel transform.
 *
 * Run with: npm run test:integration
 */
module.exports = {
	testEnvironment: "node",
	testMatch: ["**/*.integration.test.ts"],
	testPathIgnorePatterns: ["/node_modules/"],
	transform: {
		"\\.[jt]sx?$": ["babel-jest", { presets: ["babel-preset-expo"] }],
	},
	// babel-preset-expo turns process.env.EXPO_PUBLIC_* into an import of
	// expo/virtual/env (an ES module that re-exports process.env): compile it too.
	transformIgnorePatterns: ["/node_modules/(?!expo/virtual/)"],
	moduleNameMapper: {
		// Imports react-native; Node already has URL, so nothing to polyfill.
		"^react-native-url-polyfill/auto$": "<rootDir>/jest/emptyModule.js",
	},
};
