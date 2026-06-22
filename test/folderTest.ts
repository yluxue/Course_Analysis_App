import {expect} from "chai";
import * as fs from "fs-extra";
import {Suite} from "mocha";

interface FolderTestOptions<I, O, E> {
	assertOnResult: (expected: O, actual: unknown, input: I) => void | PromiseLike<void>;
	assertOnError: (expected: E, actual: unknown, input: I) => void | PromiseLike<void>;
	checkForExcessKeys: boolean;
	inputValidator?: (input: unknown) => input is I;
	outputValidator?: (output: unknown) => output is O;
	errorValidator?: (error: unknown) => error is E;
}

interface FolderTestSchema<I, O, E> {
	title: string;
	input: I;
	errorExpected?: boolean;
	verbose?: boolean;
	with?: O | E;
	filename: string;
}

const legalKeys = new Set(["title", "input", "errorExpected", "verbose", "with", "filename"]);

function getOptions<I, O, E>(provided: Partial<FolderTestOptions<I, O, E>>): FolderTestOptions<I, O, E> {
	return {
		assertOnError: () => undefined,
		assertOnResult: () => undefined,
		checkForExcessKeys: true,
		...provided,
	};
}

function readJsonFiles(path: string): string[] {
	let files: string[] = [];

	for (const entry of fs.readdirSync(path)) {
		const fullPath = `${path}/${entry}`;
		if (fs.lstatSync(fullPath).isDirectory()) {
			files = files.concat(readJsonFiles(fullPath));
		} else if (/\.json$/i.test(entry)) {
			files.push(fullPath);
		}
	}

	return files;
}

function readTests<I, O, E>(path: string): Array<FolderTestSchema<I, O, E>> {
	return readJsonFiles(path).map((file) => {
		const test = JSON.parse(fs.readFileSync(file, "utf8"));
		return {...test, filename: file.replace(`${path}/`, "")};
	});
}

function validateTest<I, O, E>(test: FolderTestSchema<I, O, E>, options: FolderTestOptions<I, O, E>): void {
	if (typeof test.title !== "string") {
		throw new Error(`${test.filename} is missing a string title.`);
	}
	if (typeof test.input === "undefined") {
		throw new Error(`${test.filename} is missing input.`);
	}
	if (typeof test.errorExpected !== "undefined" && typeof test.errorExpected !== "boolean") {
		throw new Error(`${test.filename} has a non-boolean errorExpected.`);
	}
	if (typeof test.verbose !== "undefined" && typeof test.verbose !== "boolean") {
		throw new Error(`${test.filename} has a non-boolean verbose.`);
	}
	if (options.inputValidator && !options.inputValidator(test.input)) {
		throw new Error(`${test.filename} has invalid input.`);
	}
	if (typeof test.with !== "undefined" && options.outputValidator && !test.errorExpected) {
		if (!options.outputValidator(test.with)) {
			throw new Error(`${test.filename} has invalid output.`);
		}
	}
	if (typeof test.with !== "undefined" && options.errorValidator && test.errorExpected) {
		if (!options.errorValidator(test.with)) {
			throw new Error(`${test.filename} has invalid error.`);
		}
	}
	if (options.checkForExcessKeys) {
		for (const key of Object.keys(test)) {
			if (!legalKeys.has(key)) {
				throw new Error(`${test.filename} has invalid key ${key}.`);
			}
		}
	}
}

function testFolder<I, O, E>(
	suiteName: string,
	target: (input: I) => unknown,
	folder: string,
	options: Partial<FolderTestOptions<I, O, E>> = {},
): Suite {
	const mergedOptions = getOptions(options);
	const tests = readTests<I, O, E>(folder);

	for (const test of tests) {
		validateTest(test, mergedOptions);
	}

	return describe(suiteName, function () {
		for (const test of tests) {
			it(`[${test.filename}] ${test.title}`, async function () {
				try {
					const result = await target(test.input);
					if (test.errorExpected) {
						const supplement = test.verbose ? ` with ${result}` : "";
						const message = `Expected an error but instead resolved or returned${supplement}`;
						return Promise.reject(new Error(message));
					}
					if (typeof test.with !== "undefined") {
						return mergedOptions.assertOnResult(test.with as O, result, test.input);
					}
				} catch (err) {
					if (!test.errorExpected) {
						throw err;
					}
					if (typeof test.with !== "undefined") {
						return mergedOptions.assertOnError(test.with as E, err, test.input);
					}
				}
			});
		}
	});
}

export {testFolder};
