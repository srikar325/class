// Turns an Axios error into a message we can show to the user
export const getErrorMessage = (error) => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (error.response) {
    return "Something went wrong. Please try again.";
  }

  return "Cannot reach the server. Is the backend running?";
};