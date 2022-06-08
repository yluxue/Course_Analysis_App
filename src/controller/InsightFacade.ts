import {IInsightFacade, InsightDataset, InsightDatasetKind, InsightError, NotFoundError} from "./IInsightFacade";
import {AddRoomHelper} from "./AddRoomHelper";
import {response} from "express";
import {QueryValidateHelper} from "./QueryValidateHelper";
import {QueryParseHelper} from "./QueryParseHelper";
import {AddCourseHelper} from "./AddCourseHelper";
/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */
export default class InsightFacade implements IInsightFacade {
	protected idList: string[];											// track added datasets' id
	private kindMap: Map<string, any>;									// used to track each datasets' kind via their id
	private dataset: Map<string, any[]>;		                        // used to track added dataset

	constructor() {
		// console.trace("InsightFacadeImpl::init()");
		this.idList = [];
		this.kindMap = new Map<string, any>();
		this.dataset = new Map<string, any[]>();
	}

	public addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		return new Promise( (resolve, reject) => {
			const addCourse = new AddCourseHelper();
			const addRoom = new AddRoomHelper();
			if (id === null || id.trim() === "" || id.includes("_") || id === undefined) {
				return reject(new InsightError("invalid dataset id"));
			}
			if (this.idList.includes(id)) {
				return reject(new InsightError("duplicate dataset"));
			}
			if (content === null) {
				return reject(new InsightError("no content"));
			}
			if (kind === "courses") {
				addCourse.addCourse(id, content, this.idList, this.dataset)
					.then( (ret: string[]) => {
						this.kindMap.set(id, kind);
						return resolve(ret);
					}, (ret: string[]) => {
						return reject(ret);
					});
			} else if (kind === "rooms") {
				addRoom.addRoom(id, content, this.idList, this.dataset)
					.then( (ret: string[]) => {
						this.kindMap.set(id, kind);
						return resolve(ret);
					}, (ret: string[]) => {
						return reject(ret);
					});
			} else {
				return reject(new InsightError("invalid kind"));
			}
		});
	}

	public removeDataset(id: string): Promise<string> {
		let fs = require("fs-extra");
		return new Promise( (resolve, reject) => {
			if (id === null || id === "" || id.includes("_") || id === undefined) {
				return reject(new InsightError("invalid dataset id"));
			}
			if (this.idList.includes(id)) {
				const index = this.idList.indexOf(id);
				this.idList.splice(index, 1);
				this.dataset.delete(id);
			} else {
				return reject(new NotFoundError("id does not exist"));
			}
			fs.unlink("./data/" + id + ".json", (error: any) => {
				if(error) {
					return reject("unable to delete file");
				} else {
					return resolve(id);
				}
			});
		});
	}

	public performQuery(query: any): Promise<any[]> {
		let valid = new QueryValidateHelper();
		let ret: any[] = [];
		return new Promise((resolve, reject) => {
			let validQ = valid.validQuery(query);
			if (validQ) {
				try {
					let currID = (query["OPTIONS"]["COLUMNS"][0].split("_"))[0];
					let parse = new QueryParseHelper(currID);
					if (!this.idList.includes(currID)) {
						const fs = require("fs");
						const datas = fs.readFileSync("./data/" + currID + ".json", "utf8");
						const data = JSON.parse(datas);
						this.idList.push(currID);
						this.dataset.set(currID, data);
					}
					let qData = this.dataset.get(currID);
					let copied = JSON.parse(JSON.stringify(qData));
					ret = parse.parseQuery(query, copied, currID);
				} catch (e) {
					return reject(new InsightError("Failed to perform Query"));
				}
				return resolve(ret);
			} else {
				return reject(new InsightError("Invalid Query"));
			}
		});
	}


	public listDatasets(): Promise<InsightDataset[]> {
		let ret: InsightDataset[] = [];
		return new Promise<InsightDataset[]>( (resolve) => {
			for (let [key, val] of this.dataset.entries()) {
				let data: InsightDataset = {
					id: key,
					kind: this.kindMap.get(key),
					numRows: val.length,
				};
				ret.push(data);
			}
			return resolve(ret);
		});
	}
}
