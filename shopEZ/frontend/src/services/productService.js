import api from "./api.js";

// Turns Axios' upload event into a percentage (0 to 100)
const progressHandler = (onProgress) => {
  if (!onProgress) {
    return undefined;
  }

  return (event) => {
    if (event.total) {
      onProgress(Math.round((event.loaded * 100) / event.total));
    }
  };
};
export const getProducts = async (params = {}) => {
  const response = await api.get("/products", { params });
  return response.data;
};

export const getProduct = async (id) => {
  const response = await api.get(`/products/${id}`);
  return response.data;
};

// formData holds the text fields and the "images" files
export const createProduct = async (formData, onProgress) => {
  const response = await api.post("/products", formData, {
    onUploadProgress: progressHandler(onProgress),
  });
  return response.data;
};

export const updateProduct = async (id, data) => {
  const response = await api.put(`/products/${id}`, data);
  return response.data;
};

export const deleteProduct = async (id) => {
  const response = await api.delete(`/products/${id}`);
  return response.data;
};

export const addProductImages = async (id, formData, onProgress) => {
  const response = await api.post(`/products/${id}/images`, formData, {
    onUploadProgress: progressHandler(onProgress),
  });
  return response.data;
};

export const removeProductImage = async (id, publicId) => {
  const response = await api.delete(`/products/${id}/images`, {
    data: { publicId },
  });
  return response.data;
};

export const reorderProductImages = async (id, order) => {
  const response = await api.put(`/products/${id}/images/order`, { order });
  return response.data;
};

export const replaceProductImage = async (id, formData, onProgress) => {
  const response = await api.put(`/products/${id}/images/replace`, formData, {
    onUploadProgress: progressHandler(onProgress),
  });
  return response.data;
};