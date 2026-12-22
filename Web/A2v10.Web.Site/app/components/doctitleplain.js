// Copyright © 2015-2026 Oleksandr Kukhtin. All rights reserved.

// 20261218-7960
// components/doctitleplain.js*/

(function () {

	const eventBus = require('std:eventBus');

	const documentTitle = {
		render() {
			return null;
		},
		props: ['page-title'],
		watch: {
			pageTitle(newValue) {
				this.setTitle();
			}
		},
		methods: {
			setTitle() {
				eventBus.$emit('setdoctitle', this.pageTitle, this.$root);
			}
		},
		created() {
			this.setTitle();
		}
	};

	app.components['std:doctitle'] = documentTitle;

})();