import JSZip from "jszip";
import {InsightDatasetKind, InsightError} from "./IInsightFacade";
import Log from "../Log";

export class AddRoomHelper {
	private rawBuildingInfoArray: any[] = [];
	private buildingInfoArray: any[] = [];
	private tempArr: any[] = [];
	private roomData: any[] = [];
	constructor() {
		// stub
	}

	public addRoom(id: string, content: string, idList: string[], dataset: Map<string, any>): Promise<string[]> {
		let roomPromise: Promise<string[]>;
		let roomZip = JSZip();
		const parse5 = require("parse5");
		roomPromise = new Promise((resolve, reject) => {
			roomZip
				.loadAsync(content, {base64: true})
				.then((zip: any) => {
					try {
						return zip
							.file("rooms/index.htm")
							.async("text")
							.then((htm: any) => {
								let htmFile = parse5.parse(htm);
								return htmFile;
							});
					} catch (e) {
						reject(new InsightError("No rooms folder found!"));
					}
				})
				.then((parsed: any) => {
					return this.getBuildingArr(parsed);
				})
				.then(() => {
					roomZip
						.loadAsync(content, {base64: true})
						.then((zip: any) => {
							return this.getBuildingJSON(zip);
						})
						.then((jsons: any[]) => {
							return this.addRoomData(jsons, id, idList, dataset);
						})
						.then(() => {
							resolve(idList);
						});
				})
				.catch((e) => {
					reject(new InsightError("FK U"));
				});
		});
		return roomPromise;
	}

	private getBuildingJSON(zip: JSZip): Promise<any> {
		let promises: Array<Promise<any>> = [];
		for (let building of this.buildingInfoArray) {
			let currJSPath = "rooms" + building["building_href"].substring(1);
			// TODO this might need modification as zip.file(path) may be null
			promises.push((zip.file(currJSPath) as any).async("text"));
		}
		return Promise.all(promises);
	}

	// this should correctly initialize room array
	private getRoomArr(htmlDoc: any): Promise<any> {
		let roomArr = [];
		for (let eachSet in htmlDoc) {
			if (eachSet === "parentNode") {
				continue;
			}
			if (htmlDoc[eachSet] !== null && typeof htmlDoc[eachSet] === "object") {
				roomArr.push(this.getRoomArr(htmlDoc[eachSet]));
			} else {
				if (htmlDoc[eachSet] === "table") {
					if (this.checkTable(htmlDoc)) {
						return this.getRoomDetail(htmlDoc.childNodes[3]);
					}
				}
			}
		}
		return Promise.all(roomArr);
	}

	private getRoomDetail(tbodyDoc: any): Promise<any> {
		let promise: Array<Promise<any>> = [];
		for (let room of tbodyDoc.childNodes) {
			if (room.nodeName === "tr") {
				promise.push(this.getRoomInfoTD(room));
			}
		}
		return Promise.all(promise);
	}

	private getRoomInfoTD(room: any): Promise<any> {
		let roomInfos = room.childNodes.filter((cn: any) => cn.nodeName === "td");
		return new Promise((resolve, reject) => {
			let rNum: string = "";
			let rSeat: number = 0;
			let rType: string = "";
			let rFurniture: string = "";
			let rHref: string = "";
			for (let td of roomInfos) {
				if (td.attrs[0].value === "views-field views-field-field-room-number") {
					rNum = td.childNodes[1].childNodes[0].value.trim();
					rHref = td.childNodes[1].attrs[0].value.trim();
				}
				if (td.attrs[0].value === "views-field views-field-field-room-capacity") {
					rSeat = Number(td.childNodes[0].value.trim());
				}
				if (td.attrs[0].value === "views-field views-field-field-room-furniture") {
					rFurniture = td.childNodes[0].value.trim();
				}
				if (td.attrs[0].value === "views-field views-field-field-room-type") {
					rType = td.childNodes[0].value.trim();
				}
			}
			let rInfo = {
				rooms_number: rNum,
				rooms_seats: rSeat,
				rooms_type: rType,
				rooms_furniture: rFurniture,
				rooms_href: rHref,
				rooms_shortname: "",
				rooms_fullname: "",
				rooms_address: "",
				rooms_lat: 0,
				rooms_lon: 0,
				rooms_name: "",
			};
			this.roomData.push(rInfo);
		});
	}

	private addRoomData(roomDocs: any, id: string, idList: string[], dataset: Map<string, any>): Promise<any> {
		let parse5 = require("parse5");
		return Promise.all(roomDocs)
			.then((roomFile: any) => {
				for (let eachEntry in roomFile) {
					let roomHtml = parse5.parse(roomFile[eachEntry]);
					this.getRoomArr(roomHtml).then(() => {
						Log.trace("room arr initialized");
					});
				}
				this.checkRoom();
			})
			.catch((e) => {
				Log.error(e);
			})
			.then(() => {
				let json = JSON.stringify(this.roomData);
				this.validateJson(id, json);
				idList.push(id);
				dataset.set(id, this.roomData);
			});
	}

	private validateJson(id: string, json: string): Promise<any> {
		let fs = require("fs-extra");
		return new Promise((resolve, reject) => {
			fs.writeFile("data/" + id + ".json", json, (err: any) => {
				if (err) {
					reject(err);
				} else {
					resolve(json);
				}
			});
		});
	}

	private checkRoom() {
		for (let room of this.roomData) {
			let href = room.rooms_href;
			href = href.replace("http://students.ubc.ca/campus/discover/buildings-and-classrooms/room/", "");
			let bName = href.split("-")[0];
			for (let building of this.buildingInfoArray) {
				if (bName === building.building_sname) {
					room.rooms_address = building.building_address;
					room.rooms_fullname = building.building_lname;
					room.rooms_shortname = building.building_sname;
					room.rooms_lat = building.building_lat;
					room.rooms_lon = building.building_lon;
					room.rooms_name = building.building_sname + "_" + room.rooms_number;
				}
			}
		}
	}

	// ==================== Starting here are all the method used to get building info ================
	// This checks if the table is the desired one
	private checkTable(element: any) {
		if (element.attrs[0].value === "views-table cols-5 table") {
			return true;
		}
		return false;
	}

	public getBuildingArr(htmlDoc: any): Promise<any[]> {
		let buildingArr = [];
		for (let eachSet in htmlDoc) {
			if (eachSet === "parentNode") {
				continue;
			}
			if (htmlDoc[eachSet] !== null && typeof htmlDoc[eachSet] === "object") {
				buildingArr.push(this.getBuildingArr(htmlDoc[eachSet]));
			} else {
				if (htmlDoc[eachSet] === "table") {
					if (this.checkTable(htmlDoc)) {
						return this.getBuildingDetail(htmlDoc.childNodes[3]);
					}
				}
			}
		}
		return Promise.all(buildingArr);
	}

	private getBuildingDetail(tbodyDoc: any): Promise<any> {
		let promise: Array<Promise<any>> = [];
		for (let building of tbodyDoc.childNodes) {
			if (building.nodeName === "tr") {
				promise.push(this.getBuildingInfoTD(building));
			}
		}
		return Promise.all(promise)
			.then(() => {
				for (let completedB of this.rawBuildingInfoArray) {
					completedB.building_sname = completedB.building_sname.trim();
					completedB.building_address = completedB.building_address.trim();
					if (completedB.lon !== 404 && completedB.lat !== 404) {
						this.buildingInfoArray.push(completedB);
					}
				}
			})
			.catch((e) => {
				console.log("fuck umm.. qingchong");
			});
	}

	private setGeolocation(address: string, buildingInfo: any): Promise<any> {
		return new Promise((resolve, reject) => {
			let http = require("http");
			let URI = encodeURI(address.trim());
			let restData: any;
			let URL = "http://cs310.students.cs.ubc.ca:11316/api/v1/project_team113/" + URI;
			try {
				http.get(URL, (ret: any) => {
					let data = "";
					ret.on("data", (chunk: any) => {
						data += chunk;
					});
					ret.on("end", () => {
						try {
							restData = JSON.parse(data);
							this.tempArr.push(restData.lat);
							this.tempArr.push(restData.lon);
							return resolve(this.tempArr);
						} catch (err) {
							return resolve(404);
						}
					});
				}).on("error", (err: any) => {
					this.tempArr.push(restData.lat);
					this.tempArr.push(restData.lon);
					return resolve(this.tempArr);
				});
			} catch (e) {
				return resolve(this.tempArr);
			}
		});
	}

	private getBuildingInfoTD(building: any): Promise<any> {
		let buildingInfos = building.childNodes.filter((cn: any) => cn.nodeName === "td");
		let bShortName = "";
		let bLongName = "";
		let bAddress = "";
		let bHref = "";
		for (let td of buildingInfos) {
			if (td.attrs[0].value === "views-field views-field-field-building-code") {
				bShortName = td.childNodes[0].value.trim();
			}
			if (td.attrs[0].value === "views-field views-field-title") {
				bLongName = td.childNodes[1].childNodes[0].value.trim();
				bHref = td.childNodes[1].attrs[0].value.trim();
			}
			if (td.attrs[0].value === "views-field views-field-field-building-address") {
				bAddress = td.childNodes[0].value.trim();
			}
		}
		return this.setGeolocation(bAddress, building)
			.then(() => {
				let bInfo = {
					building_sname: bShortName,
					building_lname: bLongName,
					building_address: bAddress,
					building_href: bHref,
					building_lat: this.tempArr[0],
					building_lon: this.tempArr[1],
				};
				this.tempArr = [];
				this.rawBuildingInfoArray.push(bInfo);
			})
			.catch((e) => {
				console.log("fuck");
			});
	}
	// stub
}
