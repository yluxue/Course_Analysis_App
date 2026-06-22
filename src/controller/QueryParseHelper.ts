import {InsightError} from "./IInsightFacade";
import Decimal from "decimal.js";

export class QueryParseHelper {
	public ID: string = "";
	private sectionData: any[] = [];
	public FILTER: any[] = [];
	public sField: string[] = [
		"dept",
		"id",
		"instructor",
		"title",
		"uuid",
		"fullname",
		"shortname",
		"number",
		"name",
		"address",
		"type",
		"furniture",
		"href",
	];

	constructor(id: string) {
		this.ID = id;
	}

	public parseQuery(query: any, dSet: any[], id: string): any[] {
		let ret: any[] = [];
		try {
			this.sectionData = dSet;
			this.ID = id;
			this.FILTER.push(query.WHERE);
			ret = this.whereHelper2(this.FILTER);
			if (Object.keys(query).includes("TRANSFORMATIONS")) {
				ret = this.transform(query["TRANSFORMATIONS"], ret);
			}
			ret = this.optionHelper(query["OPTIONS"], ret);
			if (ret.length > 5000) {
				throw new InsightError("4000+");
			} else {
				return ret;
			}
		} catch (e) {
			throw new InsightError("unable to perform query");
		}
	}

	private optionHelper(option: any, dataSet: any[]): any[] {
		let ret: any[] = [];
		let columnArr = option["COLUMNS"];
		for (let eachEntry of dataSet) {
			ret.push(eachEntry);
		}
		for (let eachEntry of ret) {
			for (let key of Object.keys(eachEntry)) {
				if (!columnArr.includes(key)) {
					delete eachEntry[key];
				}
			}
		}
		if (Object.keys(option).includes("ORDER")) {
			if (typeof option["ORDER"] === "string") {
				ret = this.sort1(dataSet, option["ORDER"]);
			} else {
				ret = this.sort2(dataSet, option["ORDER"]);
			}
		}
		return ret;
	}

	private sort1(dataSet: any[], key: string): any[] {
		dataSet.sort(function (a: any, b: any) {
			if (a[key] > b[key]) {
				return 1;
			}
			if (a[key] < b[key]) {
				return -1;
			}
			return 0;
		});
		return dataSet;
	}

	private sort2(dataSet: any[], key: any): any[] {
		let dir = key["dir"];
		let keys = key["keys"];
		if (dir === "UP") {
			dataSet.sort(function (a: any, b: any) {
				for (let eachEntry of keys) {
					if (a[eachEntry] > b[eachEntry]) {
						return 1;
					}
					if (a[eachEntry] < b[eachEntry]) {
						return -1;
					}
				}
				return 0;
			});
		} else {
			dataSet.sort(function (a: any, b: any) {
				for (let eachEntry of keys) {
					if (a[eachEntry] > b[eachEntry]) {
						return -1;
					}
					if (a[eachEntry] < b[eachEntry]) {
						return 1;
					}
				}
				return 0;
			});
		}
		return dataSet;
	}

	private whereHelper2(where: any[]): any[] {
		let retData: any[] = [];
		for (let eachEntry of this.sectionData) {
			if (where.length === 0) {
				retData.push(eachEntry);
				continue;
			}
			for (let curr in where) {
				if (this.clarifyComparator(eachEntry, where[curr])) {
					retData.push(eachEntry);
				}
			}
		}
		return retData;
	}

	private clarifyComparator(entry: any, whereVal: any): boolean {
		if (Object.keys(whereVal).length === 0) {
			return true;
		}
		let thisWhere = Object.keys(whereVal)[0]; // this gives keys in where
		let compVal = Object.values(whereVal)[0] as any; // this gives vals in where
		let field = Object.keys(compVal)[0]; // this gives keys in objects
		let value = Object.values(compVal)[0] as any;
		if (thisWhere === "IS") {
			let keyType = field.split("_")[1];
			if (!this.sField.includes(keyType)) {
				throw new InsightError("Key Type is Invalid");
			} else {
				return this.IsHelper(String(entry[field]), value);
			}
		} else if (thisWhere === "EQ") {
			return Number(entry[field]) === value;
		} else if (thisWhere === "GT") {
			return Number(entry[field]) > value;
		} else if (thisWhere === "LT") {
			return Number(entry[field]) < value;
		} else if (thisWhere === "OR") {
			let subEntries = Object.values(compVal);
			let ret: boolean = false;
			for (let sub of subEntries) {
				ret = this.clarifyComparator(entry, sub) || ret;
			}
			return ret;
		} else if (thisWhere === "AND") {
			let subEntries = Object.values(compVal);
			let ret: boolean = true;
			for (let sub of subEntries) {
				ret = this.clarifyComparator(entry, sub) && ret;
			}
			return ret;
		} else if (thisWhere === "NOT") {
			if (!value || value === null || Object.keys(compVal).length !== 1) {
				throw new InsightError("# of items is incorrect");
			}
			return !this.clarifyComparator(entry, compVal);
		}
		return false;
	}

	public IsHelper(x: string, y: string): boolean {
		let pos: number = y.indexOf("*", 1);
		if (pos !== -1 && !(pos === y.length - 1)) {
			throw new InsightError("Fuck the *");
		} else if (y[0] === "*" && y[y.length - 1] === "*") {
			if (x.includes(y.substring(1, y.length - 1))) {
				return true;
			}
		} else if (y[y.length - 1] === "*") {
			if (x.startsWith(y.substring(0, y.length - 1))) {
				return true;
			}
		} else if (y.trim() === "*") {
			return true;
		} else if (y[0] === "*") {
			if (x.endsWith(y.substring(1, y.length))) {
				return true;
			}
		} else if (x === y) {
			return true;
		}
		return false;
	}

	private transform(transformations: any, results: any[]): any[] {
		let applyArr = transformations["APPLY"];
		let applyKey = [];
		for (let rule of applyArr) {
			let ruleName = Object.keys(rule)[0];
			applyKey.push(ruleName);
		}
		let groupKey = [];
		let comboList: any = {};
		let combination: string = "";
		let groupArr = transformations["GROUP"];
		for (let eachEntry of groupArr) {
			groupKey.push(eachEntry);
		}
		for (let section of results) {
			for (let eachKey of groupKey) {
				combination = combination.concat(section[eachKey]);
			}
			let combArr = Object.keys(comboList);
			if (!combArr.includes(combination)) {
				comboList[combination] = [];
				comboList[combination].push(section);
			} else {
				comboList[combination].push(section);
			}
			combination = "";
		}
		let combinations = Object.values(comboList);
		let ret: any[] = [];
		for (let eachEntry of combinations) {
			let thisGroup = eachEntry as any;
			ret.push(this.applyHelper(applyArr, thisGroup));
		}
		return ret;
	}

	private applyHelper(apply: any[], group: any[]): any {
		let returnVal: number = 0;
		let modifiedSample = group[0];
		for (let eachEntry of apply) {
			let ruleName = Object.keys(eachEntry)[0];
			let ebnfName = Object.keys(eachEntry[ruleName])[0];
			let targetColumn = eachEntry[ruleName][ebnfName];
			switch (ebnfName) {
				case "MAX":
					returnVal = this.maxHelper(group, targetColumn);
					break;
				case "MIN":
					returnVal = this.minHelper(group, targetColumn);
					break;
				case "AVG":
					returnVal = this.avgHelper(group, targetColumn);
					break;
				case "SUM":
					returnVal = this.sumHelper(group, targetColumn);
					break;
				case "COUNT":
					returnVal = this.countHelper(group, targetColumn);
					break;
			}
			modifiedSample[ruleName] = returnVal;
		}
		return modifiedSample;
	}

	private maxHelper(group: any[], targetColumn: any): number {
		let max = group[0][targetColumn];
		for (let eachEntry of group) {
			if (eachEntry[targetColumn] > max) {
				max = eachEntry[targetColumn];
			}
		}
		return max;
	}

	private minHelper(group: any[], targetColumn: any): number {
		let min = group[0][targetColumn];
		for (let eachEntry of group) {
			if (eachEntry[targetColumn] < min) {
				min = eachEntry[targetColumn];
			}
		}
		return min;
	}

	private avgHelper(group: any[], targetColumn: any): number {
		const decimal = require("decimal.js");
		let avg = new decimal(0);
		for (let eachEntry of group) {
			let addParam = new decimal(eachEntry[targetColumn]);
			avg = decimal.add(avg, addParam);
		}
		let avgNum = avg / group.length;
		return Number(avgNum.toFixed(2));
	}

	private sumHelper(group: any[], targetColumn: any): number {
		let sum: number = 0;
		for (let eachEntry of group) {
			sum += eachEntry[targetColumn];
		}
		return Number(sum.toFixed(2));
	}

	private countHelper(group: any[], targetColumn: any): number {
		let temp: any[] = [];
		for (let eachEntry of group) {
			if (!temp.includes(eachEntry[targetColumn])) {
				temp.push(eachEntry[targetColumn]);
			}
		}
		return temp.length;
	}
}
