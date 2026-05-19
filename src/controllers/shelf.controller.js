import Shelf from "../models/Shelf.js";
import Product from "../models/Product.js";

export async function getShelves(req, res, next) {
  try {
    const shelves = await Shelf.find().sort({ shelfName: 1 });
    res.json({ success: true, data: shelves });
  } catch (error) {
    next(error);
  }
}

export async function getShelfById(req, res, next) {
  try {
    const shelf = await Shelf.findById(req.params.id);
    if (!shelf) return res.status(404).json({ success: false, message: "Shelf not found" });
    res.json({ success: true, data: shelf });
  } catch (error) {
    next(error);
  }
}

export async function createShelf(req, res, next) {
  try {
    const shelf = await Shelf.create(req.body);
    res.status(201).json({ success: true, message: "Shelf created", data: shelf });
  } catch (error) {
    next(error);
  }
}

export async function updateShelf(req, res, next) {
  try {
    const shelf = await Shelf.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!shelf) return res.status(404).json({ success: false, message: "Shelf not found" });
    res.json({ success: true, message: "Shelf updated", data: shelf });
  } catch (error) {
    next(error);
  }
}

export async function deleteShelf(req, res, next) {
  try {
    const shelf = await Shelf.findByIdAndDelete(req.params.id);
    if (!shelf) return res.status(404).json({ success: false, message: "Shelf not found" });
    res.json({ success: true, message: "Shelf deleted" });
  } catch (error) {
    next(error);
  }
}

export async function getShelfProducts(req, res, next) {
  try {
    const products = await Product.find({ shelf: req.params.id })
      .populate("category", "name")
      .sort({ name: 1 });
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
}
