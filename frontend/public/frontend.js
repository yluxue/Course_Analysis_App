
document.getElementById("CPSC110-Button").addEventListener("click", handleClick110);
document.getElementById("CPSC310-Button").addEventListener("click", handleClick310);


function handleClick() {
	alert("Button Clicked!");
}

function handleClick110() {
	return new Promise(function (fulfill, reject) {
		try {
			let req = new XMLHttpRequest();
			req.open("POST", "http://localhost:4321/query", true);
			req.setRequestHeader('Content-type', 'application/json');
			req.onload = function () {
				// if (req.readyState === req.DONE) {
				// 	if (req.status === 200) {
						let ret = JSON.parse(req.responseText);
						console.log(ret);
						fulfill(ret);
				// 	}
				// }
			};
			let query = {
				"WHERE": {
					"AND": [
						{
							"IS": {
								"courses_id": "110"
							}
						},
						{
							"EQ": {
								"courses_year": 2015
							}
						},
						{
							"IS": {
								"courses_dept": "cpsc"
							}
						}
					]
				},
				"OPTIONS": {
					"COLUMNS": [
						"courses_year",
						"courses_dept",
						"courses_id",
						"courses_avg"
					],
					"ORDER": "courses_year"
				}
			};
			req.send(JSON.stringify(query));
		} catch(err) {
			reject(err);
		}
	}).then((ret) => {
		generate110Table(ret);
	});
}

function handleClick310() {
	return new Promise(function (fulfill, reject) {
		try {
			let req = new XMLHttpRequest();
			req.open("POST", "http://localhost:4321/query", true);
			req.setRequestHeader('Content-type', 'application/json');
			req.onload = function () {
				// if (req.readyState === req.DONE) {
				// 	if (req.status === 200) {
						let ret = JSON.parse(req.responseText);
						console.log(ret);
						fulfill(ret);
				// 	}
				// }
			};
			let query = {
				"WHERE": {
					"AND": [
						{
							"IS": {
								"courses_id": "310"
							}
						},
						{
							"GT": {
								"courses_year": 2012
							}
						},
						{
							"IS": {
								"courses_dept": "cpsc"
							}
						}
					]
				},
				"OPTIONS": {
					"COLUMNS": [
						"courses_year",
						"courses_dept",
						"courses_id",
						"courses_pass",
						"courses_fail"
					],
					"ORDER": "courses_year"
				}
			};
			req.send(JSON.stringify(query));
		} catch(err) {
			reject(err);
		}
	}).then((ret) => {
		generate310Table(ret);
	});
}

function generate110Table(ret) {
	try {
		let rowCount = ret.result.length;
		console.log(rowCount);
		let tableDiv = document.getElementById("110-Table");
		if (tableDiv.childElementCount === 0) {
			let table = document.createElement('table');

			let tableBody = document.createElement('tbody');

			let frow = document.createElement('tr');
			let y1 = document.createElement('td');
			let a1 = document.createElement('td');
			y1.appendChild(document.createTextNode("Year"));
			a1.appendChild(document.createTextNode("Avg"));
			frow.appendChild(y1);
			frow.appendChild(a1);
			table.appendChild(frow);


			for (let i=0; i<rowCount; i++){
				let row = document.createElement('tr');


				let cell1 = document.createElement('td');


				let yearText = document.createTextNode(ret.result[i].courses_year);
				cell1.appendChild(yearText);
				row.appendChild(cell1);

				let cell2 = document.createElement('td');
				let avgText = document.createTextNode(ret.result[i].courses_avg);
				cell2.appendChild(avgText);
				row.appendChild(cell2);

				tableBody.appendChild(row);
			}

			table.appendChild(tableBody);
			tableDiv.appendChild(table);
			table.setAttribute("border", "2");
		}
	} catch (err) {
		render110Error(ret["error"]);
	}
}

function generate310Table(ret) {
	try {
		let rowCount = ret.result.length;
		console.log(rowCount);
		let tableDiv = document.getElementById("310-Table");
		if (tableDiv.childElementCount === 0) {
			let table = document.createElement('table');

			let tableBody = document.createElement('tbody');

			let frow = document.createElement('tr');
			let y1 = document.createElement('td');
			let p1 = document.createElement('td');
			let f1 = document.createElement('td');
			y1.appendChild(document.createTextNode("Year"));
			p1.appendChild(document.createTextNode("Pass"));
			f1.appendChild(document.createTextNode("Fail"));
			frow.appendChild(y1);
			frow.appendChild(p1);
			frow.appendChild(f1)
			table.appendChild(frow);


			for (let i=0; i<rowCount; i++){
				let row = document.createElement('tr');


				let cell1 = document.createElement('td');
				let yearText = document.createTextNode(ret.result[i].courses_year);
				cell1.appendChild(yearText);
				row.appendChild(cell1);

				let cell2 = document.createElement('td');
				let passText = document.createTextNode(ret.result[i].courses_pass);
				cell2.appendChild(passText);
				row.appendChild(cell2);

				let cell3 = document.createElement('td');
				let failText = document.createTextNode(ret.result[i].courses_fail);
				cell3.appendChild(failText);
				row.appendChild(cell3);

				tableBody.appendChild(row);
			}

			table.appendChild(tableBody);
			tableDiv.appendChild(table);
			table.setAttribute("border", "2");

		}
	} catch (err) {
		render310Error(ret["error"]);
	}
}

function render110Error(err) {
	let tableDiv = document.getElementById("110-Table");
	let mbox = document.createTextNode("Get CPSC110 avg unsuccessfully because of " + err);
	tableDiv.appendChild(mbox);
}

function render310Error(err) {
	let tableDiv = document.getElementById("310-Table");
	let mbox = document.createTextNode("Get CPSC310 Pass/Fail unsuccessfully because of " + err);
	tableDiv.appendChild(mbox);
}
