import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Building2,
  MapPin,
  FileText,
  Upload,
  Trash2,
  Plus,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface DocumentUpload {
  id: string;
  documentNumber: string;
  file: File | null;
  fileName: string;
}

export default function CourierRegistration() {
  const [documents, setDocuments] = useState<DocumentUpload[]>([
    { id: "1", documentNumber: "", file: null, fileName: "" },
    { id: "2", documentNumber: "", file: null, fileName: "" },
  ]);

  const handleFileChange = (id: string, file: File | null) => {
    setDocuments((docs) =>
      docs.map((doc) =>
        doc.id === id ? { ...doc, file, fileName: file?.name || "" } : doc,
      ),
    );
  };

  const handleDocumentNumberChange = (id: string, value: string) => {
    setDocuments((docs) =>
      docs.map((doc) =>
        doc.id === id ? { ...doc, documentNumber: value } : doc,
      ),
    );
  };

  const addDocument = () => {
    const newId = (documents.length + 1).toString();
    setDocuments([
      ...documents,
      { id: newId, documentNumber: "", file: null, fileName: "" },
    ]);
  };

  const removeDocument = (id: string) => {
    if (documents.length > 1) {
      setDocuments((docs) => docs.filter((doc) => doc.id !== id));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <Navbar />

      {/* Main Content */}
      <div className="container mx-auto px-6 py-12 pt-28 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6">
            <Building2 className="w-4 h-4" />
            <span className="text-sm font-medium">Courier Registration</span>
          </div>
          <h1 className="text-4xl font-bold mb-4">
            Register Your Courier Company
          </h1>
          <p className="text-lg text-muted-foreground">
            Join Nepal's fastest-growing courier network. Complete the form
            below to get started.
          </p>
        </div>

        {/* Form */}
        <div className="space-y-6">
          {/* Company Information */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                <CardTitle>Company Information</CardTitle>
              </div>
              <CardDescription>
                Enter your company's basic details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName">
                    Company Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="companyName"
                    placeholder="Enter company name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="companyEmail">
                    Company Email <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="companyEmail"
                    type="email"
                    placeholder="company@example.com"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">
                  Phone Number <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="+977 XXXXXXXXXXX"
                  required
                />
              </div>
            </CardContent>
          </Card>

          {/* Address Details */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                <CardTitle>Address Details</CardTitle>
              </div>
              <CardDescription>
                Enter your company's registered address
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="addressLine">
                  Address Line <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="addressLine"
                  placeholder="Street address, building, floor"
                  required
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">
                    City <span className="text-destructive">*</span>
                  </Label>
                  <Input id="city" placeholder="Enter city" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="province">
                    State/Province <span className="text-destructive">*</span>
                  </Label>
                  <Select>
                    <SelectTrigger id="province">
                      <SelectValue placeholder="Select province" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="koshi">Koshi Province</SelectItem>
                      <SelectItem value="madhesh">Madhesh Province</SelectItem>
                      <SelectItem value="bagmati">Bagmati Province</SelectItem>
                      <SelectItem value="gandaki">Gandaki Province</SelectItem>
                      <SelectItem value="lumbini">Lumbini Province</SelectItem>
                      <SelectItem value="karnali">Karnali Province</SelectItem>
                      <SelectItem value="sudurpashchim">
                        Sudurpashchim Province
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="postalCode">
                    Postal Code <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="postalCode"
                    placeholder="Enter postal code"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="country">
                    Country <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="country"
                    value="Nepal"
                    disabled
                    className="bg-muted"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Document Upload */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <CardTitle>Document Upload</CardTitle>
              </div>
              <CardDescription>
                Upload your company registration documents, PAN certificate, and
                other relevant documents
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {documents.map((doc, index) => (
                <div
                  key={doc.id}
                  className="space-y-4 p-4 rounded-lg border bg-card relative"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">Document {index + 1}</h3>
                    {documents.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeDocument(doc.id)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor={`docNumber-${doc.id}`}>
                        Document Number{" "}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id={`docNumber-${doc.id}`}
                        placeholder="Enter document number"
                        value={doc.documentNumber}
                        onChange={(e) =>
                          handleDocumentNumberChange(doc.id, e.target.value)
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`docUpload-${doc.id}`}>
                        Upload Document{" "}
                        <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <Input
                          id={`docUpload-${doc.id}`}
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) =>
                            handleFileChange(
                              doc.id,
                              e.target.files?.[0] || null,
                            )
                          }
                          className="hidden"
                        />
                        <label
                          htmlFor={`docUpload-${doc.id}`}
                          className="flex items-center justify-center gap-2 h-11 w-full rounded-lg border border-input bg-background px-4 py-2 text-sm cursor-pointer hover:bg-accent transition-colors"
                        >
                          {doc.fileName ? (
                            <>
                              <FileText className="w-4 h-4 text-primary" />
                              <span className="truncate text-primary">
                                {doc.fileName}
                              </span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4 text-muted-foreground" />
                              <span className="text-muted-foreground">
                                Choose file (PDF, JPG, PNG)
                              </span>
                            </>
                          )}
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={addDocument}
                className="w-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Another Document
              </Button>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-end pt-6">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="sm:w-auto"
            >
              Save as Draft
            </Button>
            <Button type="submit" size="lg" className="sm:w-auto">
              Submit Registration
            </Button>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
