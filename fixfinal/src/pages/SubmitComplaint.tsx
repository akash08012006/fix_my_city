import React, { useState, useRef } from "react";
import { useAuth } from "../components/AuthContext";
import { useRouter } from "../components/Router";
import { Upload, MapPin, AlertCircle, Sparkles, Loader2, FileImage, X, Check } from "lucide-react";

export function SubmitComplaint() {
  const { profile } = useAuth();
  const { navigate } = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  
  // Image states
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Submission states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStep, setSubmitStep] = useState<"idle" | "uploading" | "classifying" | "saving">("idle");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // File selection handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload a valid image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size exceeds 5MB limit.");
      return;
    }
    setError("");
    setImageFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Convert File to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    if (!title.trim() || !description.trim() || !location.trim()) {
      setError("Please fill in all required fields.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    let imageUrl: string | null = null;

    try {
      // Step 1: Upload image if exists
      if (imageFile && imagePreview) {
        setSubmitStep("uploading");
        const base64Content = await fileToBase64(imageFile);
        
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: base64Content,
            fileName: imageFile.name,
          }),
        });

        if (!uploadRes.ok) {
          throw new Error("Failed to upload image to portal server.");
        }

        const uploadData = await uploadRes.json();
        imageUrl = uploadData.imageUrl;
      }

      // Step 2: Call Gemini classification (AI Auto-Classification)
      setSubmitStep("classifying");
      const classifyRes = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });

      if (!classifyRes.ok) {
        throw new Error("Failed to contact Gemini classification service.");
      }

      const classification = await classifyRes.json();
      console.log("Gemini classified output:", classification);

      // Step 3: Write to Database via REST API
      setSubmitStep("saving");
      const complaintData = {
        userId: profile.uid,
        userName: profile.name,
        title: title.trim(),
        description: description.trim(),
        category: classification.category || "Other",
        priority: classification.priority || "Medium",
        imageUrl,
        location: location.trim(),
      };

      const saveRes = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(complaintData),
      });

      if (!saveRes.ok) {
        throw new Error("Failed to save complaint to MongoDB database.");
      }

      // Success! Redirect to dashboard
      navigate("/dashboard");
    } catch (err: any) {
      console.error("Submission failed:", err);
      setError(err.message || "Something went wrong while filing the complaint.");
      setIsSubmitting(false);
      setSubmitStep("idle");
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Back button / header */}
      <div className="mb-6">
        <button
          onClick={() => navigate("/dashboard")}
          className="text-xs font-bold text-slate-500 hover:text-teal-600 uppercase tracking-wider mb-2 focus:outline-none flex items-center gap-1 cursor-pointer"
        >
          ← Back to complaints
        </button>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight font-display">
          Report a Civic Issue
        </h1>
        <p className="text-slate-500 font-medium mt-1">
          Provide details of the problem. Our smart AI will categorize and route it automatically.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-2xl flex gap-3 text-sm font-medium animate-fade-in">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Submit Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          
          {/* Issue Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Short Summary / Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              disabled={isSubmitting}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Deep pothole on Main Street near intersection"
              className="block w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 focus:bg-white transition-all"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Detailed Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              disabled={isSubmitting}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue in detail. Our AI will analyze this to determine the category (Sanitation, Roads, Electricity, etc.) and priority level."
              className="block w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 focus:bg-white transition-all resize-none"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Location / Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <MapPin className="w-4.5 h-4.5" />
              </div>
              <input
                type="text"
                required
                disabled={isSubmitting}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Block B, Sector 4, near Central Park"
                className="block w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Image Drag and Drop */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Attach Photo <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            
            {imagePreview ? (
              <div className="relative rounded-lg border border-slate-200 overflow-hidden bg-slate-50 max-h-80 flex items-center justify-center">
                <img 
                  src={imagePreview} 
                  alt="Upload preview" 
                  className="max-h-80 object-contain w-full"
                />
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={removeImage}
                  className="absolute top-3 right-3 bg-slate-900/80 hover:bg-slate-900 text-white rounded-full p-1.5 transition-colors focus:outline-none cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !isSubmitting && fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all ${
                  isDragging 
                    ? "border-teal-500 bg-teal-50/30" 
                    : "border-slate-200 hover:border-slate-300 bg-slate-50/50 hover:bg-slate-50"
                } ${isSubmitting ? "opacity-50 pointer-events-none" : ""}`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />
                <Upload className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-slate-800">
                  Drag and drop your photo here, or <span className="text-teal-600">browse</span>
                </h4>
                <p className="text-xs text-slate-400 mt-1.5">
                  Supports PNG, JPG, JPEG up to 5MB
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Submit button with progress indicator steps */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider pl-1">
            <span className="text-rose-500">*</span> Required Fields
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center px-8 py-4 text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md rounded-lg disabled:opacity-80 transition-all duration-200 cursor-pointer w-full sm:w-auto"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                {submitStep === "uploading" && "Uploading photo..."}
                {submitStep === "classifying" && (
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                    AI classifying issue...
                  </span>
                )}
                {submitStep === "saving" && "Filing report..."}
              </span>
            ) : (
              <>
                Submit Report
                <Sparkles className="w-4 h-4 ml-2 text-teal-200" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
