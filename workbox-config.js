module.exports = {
	globDirectory: 'dist',
	globPatterns: [
		'**/*.{html,json,png,ico,svg,css,js}'
	],
	swDest: 'dist/sw.js',
	ignoreURLParametersMatching: [
		/^utm_/,
		/^fbclid$/
	],
	modifyURLPrefix: {
		'': '/'
	},
	navigateFallback: '/index.html',
	// Inietta il file delle notifiche dentro sw.js ad ogni build:
	importScripts: [
		'/push-handler.js'
	]
};
