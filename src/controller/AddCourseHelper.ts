import JSZip from "jszip";
import {InsightError} from "./IInsightFacade";

export class AddCourseHelper {
	constructor() {
		// stub
	}

	// Use json file to store added dataset
	public addCourse(id: string, content: string, idList: string[], dataset: Map<string, any[]>): Promise<string[]> {
		const fs = require("fs-extra");
		let originalZip = JSZip();
		let listOfPromises = Array<Promise<string>>();
		let validCourses: any = [];

		return new Promise((resolve, reject) => {
			// Load zip file and read jsons under courses dir
			originalZip
				.loadAsync(content, {base64: true})
				.then((zip: any) => {
					try {
						zip.folder("courses").forEach((relativePath: string, file: any) => {
							listOfPromises.push(file.async("text"));
						});
					} catch (e) {
						reject(new InsightError("No courses folder FOUND!"));
					}
					// All json's read, adding to dataset
					Promise.all(listOfPromises)
						.then((jsons: string[]) => {
							this.parseFile(jsons, id, validCourses);
							if (validCourses.length === 0) {
								return reject(new InsightError("Invalid CourseFile data!"));
							}
							let courseJSON = JSON.stringify(validCourses);
							return new Promise((res, rej) => {
								try {
									fs.writeFile("data/" + id + ".json", courseJSON);
									res(courseJSON);
								} catch (err: any) {
									rej(err);
								}
							});
						})
						.then(() => {
							idList.push(id);
							dataset.set(id, validCourses);
							resolve(idList);
						})
						.catch((err: any) => {
							reject("Adding dataset unsuccessful!");
						});
				})
				.catch(() => {
					reject(new InsightError("Read zip unsuccessful"));
				});
		});
	}

	// Following three methods are helpers to addCourse method
	public parseFile(jsonFiles: string[], DSId: string, validCourses: any) {
		for (let courseFile of jsonFiles) {
			let courseDetail: JSON;
			try {
				courseDetail = JSON.parse(courseFile);
				this.parseSecs(DSId, courseDetail, validCourses);
			} catch (error) {
				console.log("Error parsing a course file in dataset.");
				continue;
			}
		}
	}

	public parseSecs(DSId: string, detail: any, validCourses: any): any {
		for (let index in detail.result) {
			if (this.notValidSec(detail, index)) {
				console.log("An invalid section in course file!");
				continue;
			}
			let dept = detail.result[index].Subject;
			let ID = detail.result[index].Course;
			let avg = detail.result[index].Avg;
			let ins = detail.result[index].Professor;
			let title = detail.result[index].Title;
			let pass = detail.result[index].Pass;
			let fail = detail.result[index].Fail;
			let audit = detail.result[index].Audit;
			let uuid = detail.result[index].id;
			let section = detail.result[index].Section;
			let year = section.toLowerCase() === "overall" ? "1900" : detail.result[index].Year;
			let validSec: {[key: string]: string | number} = {
				[DSId + "_dept"]: dept,
				[DSId + "_id"]: ID,
				[DSId + "_avg"]: avg,
				[DSId + "_instructor"]: ins,
				[DSId + "_title"]: title,
				[DSId + "_pass"]: pass,
				[DSId + "_fail"]: fail,
				[DSId + "_audit"]: audit,
				[DSId + "_uuid"]: uuid,
				[DSId + "_year"]: year,
			};
			validCourses.push(validSec);
		}
	}

	public notValidSec(detail: any, i: string): boolean {
		return (
			!Object.prototype.hasOwnProperty.call(detail.result[i], "Subject") ||
			!Object.prototype.hasOwnProperty.call(detail.result[i], "Course") ||
			!Object.prototype.hasOwnProperty.call(detail.result[i], "Avg") ||
			!Object.prototype.hasOwnProperty.call(detail.result[i], "Professor") ||
			!Object.prototype.hasOwnProperty.call(detail.result[i], "Title") ||
			!Object.prototype.hasOwnProperty.call(detail.result[i], "Pass") ||
			!Object.prototype.hasOwnProperty.call(detail.result[i], "Fail") ||
			!Object.prototype.hasOwnProperty.call(detail.result[i], "Audit") ||
			!Object.prototype.hasOwnProperty.call(detail.result[i], "id") ||
			!Object.prototype.hasOwnProperty.call(detail.result[i], "Year")
		);
	}
}
