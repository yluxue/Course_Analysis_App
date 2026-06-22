import InsightFacade from "../controller/InsightFacade";
import {IInsightFacade, InsightError, NotFoundError} from "../controller/IInsightFacade";
import express, {Application} from "express";
import Log from "../Log";

export class ServerHandler {
	private static insightFacade: IInsightFacade;
	constructor() {
		ServerHandler.insightFacade = new InsightFacade();
	}

	public addDataset(req: express.Request, res: express.Response) {
		try {
			console.log(`Server::echo(..) - params: ${JSON.stringify(req.params)}`);
			let id = req.params.id;
			let kind: any = req.params.kind;
			ServerHandler.insightFacade
				.addDataset(id, req.body.toString("base64"), kind)
				.then((response: any) => {
					Log.info("Server::addDataset(..) - responding " + 200);
					res.status(200).json({result: response});
				})
				.catch((err) => {
					Log.error("Server::addDataset(..) - responding " + 400);
					res.status(400).json({error: err.message});
				});
		} catch (err: any) {
			Log.error("Server::addDataset(..) - responding " + 400);
			res.status(400).json({error: err.message});
		}
	}

	public removeDataset(req: express.Request, res: express.Response) {
		try {
			console.log(`Server::echo(..) - params: ${JSON.stringify(req.params)}`);
			let id = req.params.id;
			ServerHandler.insightFacade
				.removeDataset(id)
				.then((response: any) => {
					Log.info("Server::removeDataset(..) - responding " + 200);
					res.status(200).json({result: response});
				})
				.catch((err: any) => {
					if (err instanceof InsightError) {
						Log.info("Server::removeDataset(..) - responding " + 400);
						res.status(400).json({error: err.message});
					} else if (err instanceof NotFoundError) {
						Log.info("Server::removeDataset(..) - responding " + 404);
						res.status(404).json({error: err.message});
					}
				});
		} catch (err: any) {
			Log.info("Server::removeDataset(..) - responding " + 400);
			res.status(400).json({error: err.message});
		}
	}

	public performQuery(req: express.Request, res: express.Response) {
		try {
			let query: any = req.body;
			ServerHandler.insightFacade
				.performQuery(query)
				.then((ret) => {
					Log.info("Server::performQuery(..) - responding " + 200);
					res.status(200).json({result: ret});
				})
				.catch((err: any) => {
					Log.info("Server::performQuery(..) - responding " + 400);
					res.status(400).json({error: err.message});
				});
		} catch (err: any) {
			Log.info("Server::performQuery(..) - responding " + 400);
			res.status(400).json({error: err.message});
		}
	}

	public getDatasets(req: express.Request, res: express.Response) {
		try {
			ServerHandler.insightFacade.listDatasets().then((ret) => {
				Log.trace("Server::getDatasets(..) - responding " + 200);
				res.status(200).json({result: ret});
			});
		} catch (err: any) {
			Log.info("Server::getDatasets(..) - responding " + 400);
			res.status(400).json({error: err.message});
		}
	}
}
