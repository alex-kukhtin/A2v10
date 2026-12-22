// Copyright © 2015-2026 Oleksandr Kukhtin. All rights reserved.

/*20261222-7989*/
// components/selector.js

(function selector_component() {
	const popup = require('std:popup');
	const utils = require('std:utils');
	const platform = require('std:platform');
	const locale = window.$$locale;
	const eventBus = require('std:eventBus');

	const baseControl = component('control');

	const DEFAULT_DELAY = 300;

	Vue.component('a2-selector', {
		extends: baseControl,
		template: `
<div :class="cssClass2()"  :test-id="testId">
	<label v-if="hasLabel"><span v-text="label"/><slot name="hint"/><slot name="link"></slot></label>
	<div class="input-group">
		<div v-if="isCombo" class="selector-combo" :class="colorClass" @click.stop.prevent="open"><span tabindex="-1" class="select-text" v-text="valueText" @keydown="keyDown" ref="xcombo"
			role="combobox" :aria-label="label" :aria-expanded="String(isOpen)"/></div>
		<input v-focus v-model="query" :class="[inputClass, colorClass]" :placeholder="placeholder" v-else
			@input="debouncedUpdate" @blur.stop="blur" @keydown="keyDown" @keyup="keyUp" ref="input" 
			:readonly="disabled" @click="clickInput($event)" :tabindex="tabIndex" :aria-label="label"/>
		<slot></slot>
		<a class="selector-open" href="" @click.stop.prevent="open" v-if="caret"><span class="caret"></span></a>
		<a class="selector-clear" href="" @click.stop.prevent="clear" v-if="clearVisible" tabindex="-1">&#x2715</a>
		<validator :invalid="invalid" :errors="errors" :options="validatorOptions"></validator>
		<div class="selector-pane" v-if="isOpen" ref="pane" :class="paneClass">
			<div class="selector-body" :style="bodyStyle">
				<slot name="pane" :items="items" :is-item-active="isItemActive2" :item-name="itemName" :hit="hit" :max-chars="maxChars" :line-clamp="lineClamp" :slotStyle="slotStyle">
					<ul class="selector-ul" role="listbox">
						<li v-if="allVisible" @mousedown.prevent="clear" role="option" :aria-selected="String(isAll)"><span v-text="allText"></span></li>
						<li @mousedown.prevent="hit(itm)" :class="{'active': isItemActive(itmIndex)}"
							v-for="(itm, itmIndex) in items" :key="itmIndex"
							role="option" :aria-selected="String(isItemActive(itmIndex))" :aria-label="itemName(itm)">
							<span :style="itemStyle(itm)" :class="itemClass(itm, itmIndex)" :title="itemTitle(itm)" v-text="itemName(itm)"></span>
						</li>
					</ul>
				</slot>
			</div>
			<a v-if='canNew' class="create-elem a2-hyperlink a2-inline" role="button" @mousedown.stop.prevent="doNew()"><i class="ico ico-plus"/> <span v-text="newText"></span></a>
		</div>
		<div class="selector-pane" v-if="isOpenNew" @click.stop.prevent="dummy">
			<slot name="new-pane"></slot>
		</div>
	</div>
	<slot name="popover"></slot>
	<span class="descr" v-if="hasDescr" v-text="description"></span>
</div>
`,
		props: {
			item: Object,
			prop: String,
			itemsSource: Array,
			textItem: Object,
			textProp: String,
			colorProp: String,
			display: String,
			itemToValidate: Object,
			propToValidate: String,
			placeholder: String,
			delay: Number,
			minChars: Number,
			fetch: Function,
			hitfunc: Function,
			listWidth: String,
			listHeight: String,
			createNew: Function,
			placement: String,
			caret: Boolean,
			hasClear: Boolean,
			useAll: Boolean,
			allItem: Boolean,
			mode: String,
			fetchCommand: String,
			fetchCommandData: Object,
			maxChars: Number,
			lineClamp: Number,
			highlight: Boolean,
		},
		data() {
			return {
				isOpen: false,
				isOpenNew: false,
				loading: false,
				items: [],
				query: '',
				filter: '',
				current: -1
			};
		},
		computed: {
			valueText() {
				if (!this.item) return '';
				if (this.allVisible && this.isAll)
					return this.allText;
				if (this.hasText) {
					let el = this.item[this.prop];
					if (el && el.$isEmpty)
						return this.textItem[this.textProp];
				}
				let el = this.item[this.prop];
				if (utils.isNumber(el) && this.itemsSource) {
					el = this.itemsSource.find(x => x.$id === el);
					if (!el) return '';
				}
				return utils.simpleEval(el, this.display);
			},
			hasValue() {
				if (!this.highlight) return false;
				if (!this.item) return false;
				let el = this.item[this.prop];
				if (utils.isObjectExact(el) && el.Id && el.Id != -1)
					return true;
			},
			canNew() {
				return !!this.createNew;
			},
			clearVisible() {
				if (!this.hasClear || !this.item) return false;
				let to = this.item[this.prop];
				if (!to) return false;
				if (this.useAll && to.Id == -1) return false;
				if (utils.isDefined(to.$isEmpty))
					return !to.$isEmpty;
				return !utils.isPlainObjectEmpty(to);
			},
			hasText() { return !!this.textProp; },
			newText() {
				return `${locale.$CreateLC} "${this.query}"`;
			},
			pane() {
				return {
					items: this.items,
					isItemActive: this.isItemActive2,
					itemName: this.itemName,
					hit: this.hit
				};
			},
			paneClass() {
				if (this.placement)
					return "panel-" + this.placement;
			},
			bodyStyle() {
				let s = {};
				if (this.listWidth) {
					s.minWidth = this.listWidth;
				}
				if (this.listHeight)
					s.maxHeight = this.listHeight;
				return s;
			},
			slotStyle() {
				let r = {};
				if (this.listWidth) {
					r.width = this.listWidth;
					r.minWidth = this.listWidth;
				}
				if (this.listHeight)
					r.maxHeight = this.maxHeight;
				return r;
			},
			colorClass() {
				return this.item ? this.colorOf(this.item[this.prop]) : undefined;
			},
			debouncedUpdate() {
				let delay = this.delay || DEFAULT_DELAY;
				let update = utils.debounce(() => {
					if (!this._typed) return;
					this._typed = false;
					this.current = -1;
					this.filter = this.query;
					this.update();
				}, delay);
				// _typed: the text waits for its update; leaving, Esc, a pick or a reset before the delay takes it off
				return () => {
					this._typed = true;
					update();
				};
			},
			isCombo() {
				return this.mode === 'combo-box' || this.mode === 'hyperlink';
			},
			// in a combo mode "all" is the first item of the list and the text of the empty value; in the input mode it is reached
			// by erasing the text. allItem (a chip) shows the item only: what the reset writes, Id = -1 or null, is useAll's
			allVisible() {
				return (this.useAll || this.allItem) && this.isCombo;
			},
			allText() {
				return this.placeholder || locale.$All;
			},
			isAll() {
				let el = this.item ? this.item[this.prop] : null;
				if (!utils.isObjectExact(el))
					return !el || el == -1;
				// == : '-1' from the url; a plain value without Id is not sent by the CollectionView, so it is empty
				return el.Id == -1 || el.$isEmpty === true || (!this.ownsValue && !el.Id);
			},
			// the value is the holder's own object only when the holder is a model element;
			// a plain holder (a CollectionView's filter) keeps a reference to someone's row: replaced, never merged into or emptied
			ownsValue() {
				return !!(this.item && this.item._meta_);
			},
			// the controller to $invoke on: the holder's; a plain holder has none, so the page's. Never the value's: it may be null
			viewModel() {
				return this.item.$vm || this.$root;
			}
		},
		watch: {
			valueText(newVal) {
				if (this.hasText) {
					let el = this.item[this.prop];
					if (!el || !el.$isEmpty)
						this.textItem[this.textProp] = ''; // clear text
				}
				this.query = this.valueText;
			}
		},
		methods: {
			dummy() {

			},
			__clickOutside() {
				this.isOpen = false;
				this.isOpenNew = false;
			},
			colorOf(el) {
				if (!this.colorProp) return undefined;
				let clr = utils.simpleEval(el, this.colorProp);
				return clr ? `color color-${clr}` : undefined;
			},
			cssClass2() {
				let cx = this.cssClass();
				if (this.isOpen || this.isOpenNew)
					cx += ' open';
				if (this.mode === 'hyperlink')
					cx += ' selector-hyperlink';
				else if (this.mode === 'combo-box')
					cx += ' selector-combobox';
				if (this.hasValue)
					cx += ' has-value';
				return cx;
			},
			isItemActive(ix) {
				return ix === this.current;
			},
			isItemActive2(ix, row) {
				if (!row)
					return this.isItemActive(ix);
				if (this.current === -1)
					return false;
				return this.items[this.current] === row;
			},
			itemName(itm) {
				let v = utils.simpleEval(itm, this.display);
				if (this.maxChars)
					return utils.text.maxChars(v, this.maxChars);
				return v;
			},
			blur() {
				let text = this.query;
				if (this.hasText && text !== this.valueText) {
					let to = this.item[this.prop];
					if (to && to.$empty)
						to.$empty();
					this.textItem[this.textProp] = text;
				}
				else if (this._typed && text === '')
					this.clear(); // erased and left before the delay
				this.cancel();
			},
			open() {
				if (!this.isOpen) {
					eventBus.$emit('closeAllPopups');
					if (this.current != -1)
						this.$nextTick(() => this.scrollIntoView());
						//setTimeout(, 0);
					this.doFetch(this.allVisible && this.isAll ? '' : this.valueText, true);
					if (this.isCombo) {
						let combo = this.$refs['xcombo'];
						if (combo)
							combo.focus();
					} else {
						let input = this.$refs['input'];
						if (input)
							input.focus();
					}
				}
				this.isOpen = !this.isOpen;
			},
			cancel() {
				this._typed = false;
				this.query = this.valueText;
				this.isOpen = false;
			},
			keyUp(event) {
				if (this.isOpen && event.which === 27) {
					event.preventDefault();
					event.stopPropagation();
					this.cancel();
				} else if (event.which === 13) {
					if (this.hasText)
						this.blur();
				}
			},
			clickInput(event) {
				if (this.caret && !this.isOpen) {
					event.stopPropagation();
					event.preventDefault();
					this.open();
				}
			},
			keyDown(event) {
				if (!this.isOpen) {
					if (event.which === 115)
						this.open();
					return;
				}
				event.stopPropagation();
				switch (event.which) {
					case 27: // esc
						event.preventDefault();
						break;
					case 13: // enter
						if (!this.items[this.current]) return;
						this.hit(this.items[this.current]);
						break;
					case 40: // down
						event.preventDefault();
						if (!this.items.length) return;
						this.current += 1;
						if (this.current >= this.items.length)
							this.current = 0;
						this.query = this.itemName(this.items[this.current]);
						this.scrollIntoView();
						break;
					case 38: // up
						event.preventDefault();
						if (!this.items.length) return;
						this.current -= 1;
						if (this.current < 0)
							this.current = this.items.length - 1;
						this.query = this.itemName(this.items[this.current]);
						this.scrollIntoView();
						break;
					case 115: // F4
						this.cancel();
						break;
					default:
						return;
				}
			},
			itemTitle(itm) {
				if (this.lineClamp > 0)
					return this.itemName(itm)
				return '';
			},
			itemStyle(itm) {
				if (this.lineClamp > 0)
					return { '-webkit-line-clamp': this.lineClamp };
				return undefined;
			},
			itemClass(itm, itmIndex) {
				let cls = '';
				if (this.lineClamp > 0)
					cls += ' line-clamp';
				let clr = this.colorOf(itm);
				if (clr)
					cls += ' ' + clr;
				return cls;
			},
			hit(itm) {
				this._typed = false;
				let obj = this.item[this.prop];
				this.query = this.valueText;
				this.isOpen = false;
				this.isOpenNew = false;
				this.current = this.items.indexOf(itm);
				this.$nextTick(() => {
					if (this.hitfunc) {
						this.hitfunc.call(this.item.$root, itm, this.item, this.prop);
						return;
					}
					if (obj && obj.$merge && this.ownsValue)
						obj.$merge(itm, true /*fire*/);
					else if (utils.isNumber(obj))
						this.item[this.prop] = itm.$id;
					else
						platform.set(this.item, this.prop, itm);
				});
			},
			clear() {
				this._typed = false;
				this.query = '';
				this.isOpen = false;
				this.isOpenNew = false;
				this.current = -1;
				let obj = this.item[this.prop];
				if (!this.ownsValue) {
					// under useAll "all" is a value, so it is written over null, too
					if (utils.isNumber(obj))
						this.item[this.prop] = this.useAll ? -1 : 0;
					else
						platform.set(this.item, this.prop, this.useAll ? { Id: -1, Name: '' } : null);
					return;
				}
				if (!obj) return;
				if (this.useAll) {
					obj.Id = -1;
					obj.Name = '';
					return;
				} 
				if (obj.$empty)
					obj.$empty();
				else if (utils.isObjectExact(obj))
					utils.clearObject(obj);
			},
			scrollIntoView() {
				this.$nextTick(() => {
					let pane = this.$refs['pane'];
					if (!pane) return;
					let elem = pane.querySelector('.active');
					if (!elem) return;
					elem.scrollIntoView(false);
				});
			},
			update() {
				let text = this.query || '';
				let chars = +(this.minChars || 0);
				if (chars && text.length < chars) return;
				//this.items = [];
				this.isOpen = true;
				this.isOpenNew = false;
				if (text === '') {
					this.clear();
					return;
				}
				this.doFetch(text, false);
			},
			doFetch(text, all) {
				if (this.itemsSource) {
					if (this.items !== this.itemsSource) {
						this.items = this.itemsSource;
						this.current = -1;
					}
					let fi = -1;
					let el = this.item[this.prop];
					if (utils.isNumber(el))
						fi = this.items.findIndex(x => x.Id === el);
					else
						fi = this.items.indexOf(el);
					if (fi !== -1) {
						this.current = fi;
						setTimeout(() => this.scrollIntoView(), 10);
					}
					return;
				}
				this.loading = true;
				let no = this._fetchNo = (this._fetchNo || 0) + 1;
				let fData = this.fetchData(text, all);
				if (fData.then) {
					// promise
					fData.then((result) => {
						if (no !== this._fetchNo) return; // a newer request is on its way
						this.loading = false;
						// first property from result
						let prop = Object.keys(result)[0];
						this.items = result[prop];
						if (this.items.length)
							this.current = 0;
					}).catch(() => {
						if (no === this._fetchNo)
							this.items = [];
					});
				} else {
					if (utils.isArray(fData)) {
						if (this.items != fData) {
							if (this.items.length != fData.length)
								this.current = -1; // reset current element
							this.items = fData;
						}
					}
				}
			},
			fetchData(text, all) {
				all = all || false;
				// a delegate reaches the page by the $vm of its element: after clear() of a filter an empty object stands for null
				let elem = this.item[this.prop] || {};
				if (!('$vm' in elem)) {
					// plain object hack
					Object.defineProperty(elem, '$vm', { value: this.viewModel, writable: false, enumerable: false });
				}
				if (this.fetch) {
					return this.fetch.call(this.item.$root, elem, text, all);
				} else if (this.fetchCommand) {
					if (!text) return [];
					let fc = this.fetchCommand.split('/');
					let action = fc.pop();
					let invokeArg = Object.assign({}, { Text: text }, this.fetchCommandData);
					return this.viewModel.$invoke(action, invokeArg, fc.join('/'));
				}
				console.error('Selector. Fetch or Delegate not defined');
			},
			doNew() {
				this.isOpen = false;
				if (this.createNew) {
					let elem = this.item[this.prop];
					let arg = {
						elem: elem,
						text: this.query
					};
					this.createNew(arg);
				}
			}
		},
		mounted() {
			popup.registerPopup(this.$el);
			this.query = this.valueText;
			this.$el._close = this.__clickOutside;
		},
		beforeDestroy() {
			popup.unregisterPopup(this.$el);
		}
	});
})();