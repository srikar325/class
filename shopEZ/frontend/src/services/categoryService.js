import api from "./api.js";

export const getCategories = async () => {
  const response = await api.get("/categories");
  return response.data;
};

// formData holds "name", "description" and optionally an "image" file
export const createCategory = async (formData) => {
  const response = await api.post("/categories", formData);
  return response.data;
};

export const updateCategory = async (id, formData) => {
  const response = await api.put(`/categories/${id}`, formData);
  return response.data;
};

export const removeCategoryImage = async (id) => {
  const response = await api.delete(`/categories/${id}/image`);
  return response.data;
};

export const deleteCategory = async (id) => {
  const response = await api.delete(`/categories/${id}`);
  return response.data;
};