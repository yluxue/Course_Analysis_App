import {QueryValidateHelper} from "./QueryValidateHelper";

export class ApplyValidity {
	private applyTokens: string[] = ["MAX", "MIN", "AVG", "COUNT", "SUM"];
	public mField: string[] = ["avg", "pass", "fail", "audit", "year", "lat", "lon", "seats"];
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

	public validateApply(obj: any, applyKeys: string[], qHelper: QueryValidateHelper): boolean {
		if (obj === undefined || obj === null) {
			return false;
		}
		let objKey = Object.keys(obj);
		if (objKey === undefined || objKey === null) {
			return false;
		}
		if (objKey.length !== 1) {
			return false;
		}
		if (objKey[0] === "") {
			return false;
		}
		if (applyKeys.includes(objKey[0])) {
			console.log("same name appears in APPLY!");
			return false;
		}
		let objVal = obj[objKey[0]];
		if (objVal === undefined || objVal === null) {
			console.log("apply object has undefined or null value!");
			return false;
		}
		let objValKeys = Object.keys(objVal);
		if (objValKeys === undefined || objValKeys === null) {
			console.log("apply object's val's key undefined or null!");
			return false;
		}
		if (!this.applyTokens.includes(objValKeys[0])) {
			console.log("apply object's val's key invalid!");
			return false;
		}
		let objVKVal = objVal[objValKeys[0]]; // this is the key after max avg etc
		if (objVKVal === undefined || objVKVal === null) {
			console.log("apply object's val's val undefined or null");
			return false;
		}
		if (typeof objVKVal !== "string" || !(qHelper.validSKey(objVKVal) || qHelper.validMKey(objVKVal))) {
			console.log("apply object's val's val not a string or invalid");
			return false;
		}
		if (objValKeys[0] !== "COUNT") {
			if (this.sField.includes(objVKVal.split("_")[1])) {
				return false;
			}
		}
		applyKeys.push(objKey[0]);
		return true;
	}
}
