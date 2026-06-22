import {ApplyValidity} from "./ApplyValidity";

export class QueryValidateHelper {
	public mComparator: string[] = ["LT", "GT", "EQ", "IS"];
	public logicComparator: string[] = ["AND", "OR"];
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

	public columnKeys: string[] = []; // contains all column keys
	public orderKeys: string[] = [];
	public transKeys: string[] = []; // contains all trans keys
	public applyKeys: string[] = [];
	public applyChecker = new ApplyValidity();
	private transformOn: boolean = false;
	public validQuery(query: any): boolean {
		let check1 = this.checkMissingFields(Object.keys(query));
		if (!check1) {
			return false;
		}
		let check2 = this.checkWhereANDOption(query);
		if (!check2) {
			return false;
		}
		let transformValidity: boolean = false;
		if (query.TRANSFORMATIONS !== undefined && query.TRANSFORMATIONS !== null) {
			this.transformOn = true;
			transformValidity = this.transformValidator(query.TRANSFORMATIONS);
		}
		let whereValidity = this.whereValidator(query.WHERE);
		let optionValidity = this.optionsValidator(query.OPTIONS);
		if (this.transformOn) {
			return whereValidity && optionValidity && transformValidity; // stub
		} else {
			return whereValidity && optionValidity;
		}
	}

	private transformValidator(transform: any): boolean {
		if (Object.keys(transform).length !== 2) {
			console.log("Transformations does not have exactly 2 elements!");
			return false;
		}
		if (transform.APPLY === null || transform.APPLY === undefined) {
			console.log("APPLY in TRANSFORM undefined or null!");
			return false;
		}
		if (transform.GROUP === null || transform.GROUP === undefined) {
			console.log("GROUP in TRANSFORM undefined or null!");
			return false;
		}
		if (!Array.isArray(transform.GROUP)) {
			console.log("GROUP is not an array!");
			return false;
		}
		if (!Array.isArray(transform.APPLY)) {
			console.log("APPLY is not an array!");
			return false;
		}
		if (transform.GROUP.length === 0) {
			console.log("GROUP is empty!");
			return false;
		}
		for (let gkey of transform.GROUP) {
			if (!(this.validSKey(gkey) || this.validMKey(gkey))) {
				console.log("key in GROUP invalid");
				return false;
			} else {
				this.transKeys.push(gkey);
			}
		}
		for (let obj of transform.APPLY) {
			if (!this.applyChecker.validateApply(obj, this.applyKeys, this)) {
				return false;
			}
			this.transKeys.push(Object.keys(obj)[0]);
		}

		return true; // stub
	}

	private checkMissingFields(fields: any): boolean {
		if (!fields.includes("WHERE")) {
			console.log("Missing WHERE");
			return false;
		}
		if (!fields.includes("OPTIONS")) {
			console.log("Missing OPTIONS");
			return false;
		}
		return true;
	}

	private checkWhereANDOption(query: any): boolean {
		if (query.WHERE === undefined || query.WHERE === null) {
			console.log("Empty/Undefined WHERE");
			return false;
		}
		if (typeof query.WHERE !== "object" || Array.isArray(query.WHERE)) {
			console.log("Incorrect WHERE field");
			return false;
		}
		if (query.OPTIONS === undefined || query.OPTIONS === null) {
			console.log("Empty/Undefined OPTIONS");
			return false;
		}
		if (typeof query.OPTIONS !== "object") {
			console.log("Incorrect OPTIONS field");
			return false;
		}
		return true;
	}

	private whereValidator(where: any): boolean {
		let whereElements = Object.keys(where).length;
		// empty where case
		if (whereElements === 0) {
			return true;
		}
		if (whereElements === 1) {
			return this.whereContentValidator(where);
		}
		return false;
	}

	// recursive fn to check the validity of WHERE content (recursive as complex query exist)
	private whereContentValidator(wContent: any): boolean {
		for (let element in wContent) {
			// evaluate the case where the comparator are logicComparator
			if (this.logicComparator.includes(element)) {
				if (typeof wContent[element] !== "object" || !wContent[element] || wContent[element] === null) {
					console.log("content of " + element + " is not an object or is undefined/empty");
					return false;
				}
				if (!Array.isArray(wContent[element])) {
					console.log("AND/OR should be an array but isn't");
					return false;
				}
				if (wContent[element].length === 0) {
					console.log("expect criteria but has nothing");
					return false;
				}

				for (let innerElement in wContent[element]) {
					let v = this.whereContentValidator(wContent[element][innerElement]);
					if (!v) {
						return false;
					}
				}
				// evaluate the case where the comparator are mComparator
			} else if (this.mComparator.includes(element)) {
				let mKeys = Object.keys(wContent[element]);
				if (mKeys.length !== 1) {
					console.log("mComparator should only have one criteria!");
					return false;
				}
				//  validMSKeyVal checking the MSKey Val pair in the mComparator
				let mk = mKeys[0];
				// TODO might need to check mk in the dataset
				let mkVal = wContent[element][mk];
				if (element === "IS") {
					if (!this.validSKeyVal(mk, mkVal)) {
						console.log("sKey Val pair in criteria invalid!");
						return false;
					}
				}
				if (!(this.validSKeyVal(mk, mkVal) || this.validMKeyVal(mk, mkVal))) {
					console.log("key val pair invalid!");
					return false;
				}
			} else if (element === "NOT") {
				return this.whereContentValidator(wContent[element]);
			} else {
				console.log("filter isn't any of given filter ");
				return false;
			}
		}
		return true;
	}

	public validSKey(key: string): boolean {
		let sk = key.split("_");
		if (sk.length !== 2) {
			return false;
		}
		if (!this.sField.includes(sk[1])) {
			// console.log("incorrect sKey! (incorrect sField)");
			return false;
		}
		return true;
	}

	public validMKey(key: string): boolean {
		let mk = key.split("_");
		if (mk.length !== 2) {
			return false;
		}
		if (!this.mField.includes(mk[1])) {
			// console.log("incorrect mKey! (incorrect mField)");
			return false;
		}
		return true;
	}

	// check NumberKeyVal validity
	private validMKeyVal(key: string, val: any): boolean {
		let kv = this.validMKey(key);
		return typeof val === "number" && kv;
	}

	// check StringKeyVal validity
	private validSKeyVal(key: string, val: any): boolean {
		let kv = this.validSKey(key);
		return typeof val === "string" && kv;
	}

	// ====================== Validate OPTIONS ========================
	private checkCOLUMNS(fields: string[]): boolean {
		if (!(fields[0] === "COLUMNS")) {
			console.log("First element in OPTIONS isn't COLUMNS");
			return false;
		}
		return true;
	}

	private optionsValidator(oObject: any): boolean {
		if (!this.checkCOLUMNS(Object.keys(oObject))) {
			return false;
		}
		for (let element in oObject) {
			if (element === "COLUMNS") {
				let COL = oObject["COLUMNS"];
				for (let key of COL) {
					if (typeof key !== "string") {
						console.log("keys in COLUMNS aren't string!");
						return false;
					}
					if (!(this.validSKey(key) || this.validMKey(key))) {
						if (!this.transformOn || !this.transKeys.includes(key)) {
							console.log("keys invalid");
							return false;
						}
					}
					this.columnKeys.push(key);
				}
			} else if (element === "ORDER") {
				let order = oObject["ORDER"];
				if (typeof order === "object") {
					return this.complexOrderValidity(order);
				} else if (typeof order !== "string") {
					console.log("order not a string!");
					return false;
				} else {
					// TODO NOW NEED TO CHECK THE KEYS SELF DEFINED
					if (!(this.validMKey(order) || this.validSKey(order))) {
						if (!this.transformOn || !this.transKeys.includes(order)) {
							console.log("order key not valid");
							return false;
						}
					}
					// if (!this.columnKeys.includes(order)) {
					// 	console.log("order not in COLUMNS!");
					// 	return false;
					// }
					this.orderKeys.push(order);
				}
			} else {
				console.log("OPTIONS contain at least one invalid element!");
				return false;
			}
		}
		return true; // stub
	}

	private complexOrderValidity(obj: any): boolean {
		if (obj === undefined || obj === null) {
			return false;
		}
		if (obj.dir === undefined || obj.dir === null || obj.keys === undefined || obj.keys === null) {
			return false;
		}
		if (!(obj.dir === "UP" || obj.dir === "DOWN")) {
			return false;
		}
		if (!Array.isArray(obj.keys) || obj.keys.length === 0) {
			return false;
		}
		for (let key of obj.keys) {
			if (!(this.validSKey(key) || this.validMKey(key))) {
				if (!(this.transformOn || this.transKeys.includes(key))) {
					return false;
				}
			}
			this.orderKeys.push(key);
		}
		return true;
	}
}
