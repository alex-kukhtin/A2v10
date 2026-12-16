// Copyright © 2021 Alex Kukhtin. All rights reserved.

describe("Utilities", function () {

	const utils = require('std:utils');

	function f() {

	};

	let p = new Promise((resolve, reject) => { });
	let d = new Date();

	it("is functions", function () {
		expect(utils.isFunction(f)).toBe(true);
		expect(utils.isFunction(p)).toBe(false);
		expect(utils.isPromise(p)).toBe(true);
		expect(utils.isPromise(f)).toBe(false);
		expect(utils.isString('')).toBe(true);
		expect(utils.isString(f)).toBe(false);
		expect(utils.isNumber(1)).toBe(true);
		expect(utils.isBoolean(true)).toBe(true);
	});

	it("is date", function () {
		expect(utils.isDateCtor(Date)).toBe(true);
		expect(utils.isDate(d)).toBe(true);
		expect(utils.isObject(d)).toBe(true);
	});

	it("ensure type (number)", function () {
		expect(utils.ensureType(Number, undefined)).toBe(0);
		expect(utils.ensureType(Number, "23455")).toBe(23455);
	});

	it("ensure type (string)", function () {
		expect(utils.ensureType(String, undefined)).toBe('');
		expect(utils.ensureType(String, "S")).toBe("S");
		expect(utils.ensureType(String, 234)).toBe("234");
	});

	it("ensure type (boolean)", function () {
		expect(utils.ensureType(Boolean, undefined)).toBe(false);
		expect(utils.ensureType(Boolean, true)).toBe(true);
		expect(utils.ensureType(Boolean, 'true')).toBe(true);
		expect(utils.ensureType(Boolean, '1')).toBe(true);
		expect(utils.ensureType(Boolean, false)).toBe(false);
		expect(utils.ensureType(Boolean, 1)).toBe(true);
		expect(utils.ensureType(Boolean, 'false')).toBe(false);
	});
});

describe("Utilities: text.sanitize", function () {

	const sanitize = require('std:utils').text.sanitize;

	it("keeps allowed markup", function () {
		expect(sanitize('<b>ok</b><br>x')).toBe('<b>ok</b><br>x');
		expect(sanitize("Контрагент '<b>Назва</b>' вже існує")).toBe("Контрагент '<b>Назва</b>' вже існує");
		expect(sanitize('<ul><li class="c">1</li></ul>')).toBe('<ul><li class="c">1</li></ul>');
	});

	it("null, undefined, non-string", function () {
		expect(sanitize(null)).toBe('');
		expect(sanitize(undefined)).toBe('');
		expect(sanitize(42)).toBe('42');
		expect(sanitize('')).toBe('');
	});

	it("drops event handlers and unsafe elements", function () {
		expect(sanitize('<img src=x onerror=alert(1)>')).toBe('');
		expect(sanitize('<svg onload=alert(1)><script>alert(2)</script></svg>t')).toBe('t');
		expect(sanitize('<SCRIPT>alert(3)</SCRIPT>x')).toBe('x');
		expect(sanitize('<iframe src="https://a2v10.com"></iframe>x')).toBe('x');
		expect(sanitize('<style>b{}</style>x')).toBe('x');
		expect(sanitize('<p onclick="alert(5)" style="x">p</p><!-- c -->')).toBe('<p>p</p>');
	});

	it("unwraps unknown tags, keeps their text", function () {
		expect(sanitize('<font color=red>Сума</font>')).toBe('Сума');
		expect(sanitize('<font><img src=x onerror=alert(4)>y</font>')).toBe('y');
	});

	it("href: http(s) and relative only", function () {
		expect(sanitize('<a href="https://a2v10.com" class="c">a</a>')).toBe('<a href="https://a2v10.com" class="c">a</a>');
		expect(sanitize('<a href="/page/1">a</a>')).toBe('<a href="/page/1">a</a>');
		expect(sanitize('<a href="#top">a</a>')).toBe('<a href="#top">a</a>');
		expect(sanitize('<a href="javascript:alert(1)" onclick="x">a</a>')).toBe('<a>a</a>');
		expect(sanitize('<a href=" JaVa&#x09;ScRiPt:alert(1)">a</a>')).toBe('<a>a</a>');
		expect(sanitize('<a href="data:text/html,x">a</a>')).toBe('<a>a</a>');
		expect(sanitize('<a href="vbscript:x">a</a>')).toBe('<a>a</a>');
		expect(sanitize('<span href="https://a2v10.com">a</span>')).toBe('<span>a</span>');
	});

	it("parsing runs nothing", function (done) {
		window.__sanitizeFired = 0;
		sanitize('<img src=x onerror="window.__sanitizeFired++"><svg onload="window.__sanitizeFired++"></svg>');
		setTimeout(function () {
			expect(window.__sanitizeFired).toBe(0);
			delete window.__sanitizeFired;
			done();
		}, 200);
	});
});

