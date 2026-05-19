import Shelf from "../models/Shelf.js";
import Product from "../models/Product.js";

export async function getShelves(req, res, next) {
  try {
    const shelves = await Shelf.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      data: shelves
    });
  } catch (error) {
    next(error);
  }
}

export async function createShelf(req, res, next) {
  try {
    const shelf = await Shelf.create(req.body);

    res.status(201).json({
      success: true,
      message: "Shelf created successfully",
      data: shelf
    });
  } catch (error) {
    next(error);
  }
}

export async function getShelfProducts(req, res, next) {
  try {
    const products = await Product.find({ shelf: req.params.id });

    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    next(error);
  }
}