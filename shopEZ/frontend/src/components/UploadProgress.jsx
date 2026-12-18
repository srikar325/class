import "./ImageUploader.css";

function UploadProgress({ percent }) {
  return (
    <div className="progress-wrap">
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>

      <p className="progress-text">
        {percent < 100
          ? `Uploading... ${percent}%`
          : "Processing images on Cloudinary..."}
      </p>
    </div>
  );
}

export default UploadProgress;