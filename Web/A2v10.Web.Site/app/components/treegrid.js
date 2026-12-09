// Copyright © 2022-2026 Oleksandr Kukhtin. All rights reserved.

// 20261209-7989
// components/treegrid.js

(function () {

	const utils = require('std:utils');
	const eventBus = require('std:eventBus');

	let debouncedUpdate = utils.debounce((pane) => {
		if (!pane) return;
		let elem = pane.querySelector('.active');
		if (!elem) return;
		if (elem && elem.scrollIntoViewCheck)
			elem.scrollIntoViewCheck();
	}, 300);


	let gridTemplate = `
<table v-lazy="root">
	<colgroup><col class="fit c-m" v-if=isMarkCell></col><slot name="columns" v-bind:that="that"></slot></colgroup>
	<thead><tr>
		<th class="c-m" v-if=isMarkCell :class=gridLines></th>
		<slot name="header" v-bind:that="that"></slot>
	</tr></thead>
	<tbody ref="pane">
		<tr v-for="(itm, ix) in rows" :class="rowClass(itm)" :aria-current="itm.elem.$selected ? 'true' : null"
				@click.stop="select(itm)" v-on:dblclick.prevent="dblClick($event, itm)">
			<td class="c-m" v-if=isMarkCell :class="rowMarkClass(itm)"></td>
			<slot name="row" v-bind:itm="itm.elem" v-bind:that="that"></slot>
		</tr>
	</tbody>
</table>
`;

	Vue.component('tree-grid', {
		template: gridTemplate,
		props: {
			root: [Object, Array],
			item: String,
			folderStyle: String,
			doubleclick: Function,
			isFolder: String,
			mark: String,
			markStyle: String,
			gridLines: String
		},
		computed: {
			rows() {
				let arr = [];
				let collect = (pa, lev) => {
					for (let i = 0; i < pa.length; i++) {
						let el = pa[i];
						let ch = el[this.item];
						arr.push({ elem: el, level: lev });
						if (ch && el.$expanded)
							collect(ch, lev + 1);
					}
				};
				if (Array.isArray(this.root))
					collect(this.root, 0);
				else
					collect(this.root[this.item], 0);
				return arr;
			},
			sortColumn() {
				let sort = {
					dir: '',
					order: ''
				};
				let mi = this.root.$ModelInfo;
				if (!mi)
					return sort;
				sort.dir = (mi.SortDir || '').toLowerCase();
				sort.order = (mi.SortOrder || '').toLowerCase();
				return sort;
			},
			that() {
				return this;
			},
			isMarkCell() {
				return this.markStyle === 'marker' || this.markStyle === 'both';
			},
			isMarkRow() {
				return this.markStyle === 'row' || this.markStyle === 'both';
			}
		},
		methods: {
			toggle(itm) {
				itm.$select(this.root);
				if (itm.$expand) {
					if (!itm.$expanded)
						itm.$expand();
					else
						itm.$expanded = false;
				}
				else
					itm.$expanded = !itm.$expanded;
			},
			select(itm) {
				eventBus.$emit('closeAllPopups');
				itm.elem.$select(this.root);
			},
			dblClick(evt, itm) {
				eventBus.$emit('closeAllPopups');
				evt.stopImmediatePropagation();
				window.getSelection().removeAllRanges();
				if (this.doubleclick)
					this.doubleclick();
			},
			hasChildren(itm) {
				var hc = utils.isDefined(itm.$hasChildren) && itm.$hasChildren;
				let ch = itm[this.item];
				return hc || (ch && ch.length > 0);
			},
			isRowFolder(elm) {
				if (this.hasChildren(elm))
					return true;
				if (this.isFolder)
					return utils.simpleEval(elm, this.isFolder);
				return '';
			},
			rowMarkClass(itm) {
				if (this.isMarkRow && this.mark)
					return utils.simpleEval(itm.elem, this.mark) + ' ' + this.gridLines;
				return this.gridLines;
			},
			rowMarker(itm) {
				if (this.isMarkRow && this.mark)
					return utils.simpleEval(itm.elem, this.mark);
				return '';
			},
			rowClass(itm) {
				let cls = `lev lev-${itm.level} ` + this.rowMarker(itm);
				if (itm.elem.$selected)
					cls += ' active';
				if (this.isRowFolder(itm.elem) && this.folderStyle !== 'none')
					cls += ' ' + this.folderStyle;
				return cls;
			},
			toggleClass(itm) {
				return itm.$expanded ? 'expanded' : 'collapsed';
			},
			columnClass(sort, fitcol) {
				let col = this.sortColumn;
				let cls = {
					sorted: false,
					fit: fitcol,
				};
				if (sort.toLowerCase() === col.order) {
					cls.sorted = true;
				}
				return cls;
			},
			headerClass(sort) {
				let col = this.sortColumn;
				if (col.order === (sort || '').toLowerCase())
					return col.dir;
				return null;
			},
			doSort(prop) {
				prop = (prop || '').toLowerCase();
				this.$parent.$emit('sort', prop);
			}
		},
		updated() {
			debouncedUpdate(this.$refs['pane']);
		}
	});
})();
