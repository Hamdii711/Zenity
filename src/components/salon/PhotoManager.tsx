import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Trash2, Upload } from "lucide-react";
import { showError, showSuccess } from "@/utils/toast";
import { Skeleton } from "@/components/ui/skeleton";

type SalonPhoto = {
  id: string;
  photo_url: string;
};

export const PhotoManager = () => {
  const { salon, user } = useAuth();
  const [photos, setPhotos] = useState<SalonPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const fetchPhotos = async () => {
      if (!salon) return;
      const { data, error } = await supabase.from("salon_photos").select("*").eq("salon_id", salon.id);
      if (error) {
        showError("Erreur lors de la récupération des photos.");
      } else {
        setPhotos(data);
      }
      setLoading(false);
    };
    fetchPhotos();
  }, [salon]);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files || event.target.files.length === 0 || !user || !salon) return;
    const file = event.target.files[0];
    setUploading(true);
    try {
      const filePath = `${user.id}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from("salon_photos").upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("salon_photos").getPublicUrl(filePath);
      const photoUrl = urlData.publicUrl;

      const { data: newPhoto, error: insertError } = await supabase
        .from("salon_photos")
        .insert({ salon_id: salon.id, user_id: user.id, photo_url: photoUrl })
        .select()
        .single();
      if (insertError) throw insertError;

      setPhotos(prev => [...prev, newPhoto]);
      showSuccess("Photo ajoutée avec succès !");
    } catch (error: any) {
      showError(error.message);
    } finally {
      setUploading(false);
      event.target.value = ""; // Reset file input
    }
  };

  const handleDelete = async (photo: SalonPhoto) => {
    const filePath = photo.photo_url.split('/').slice(-2).join('/');
    try {
      const { error: storageError } = await supabase.storage.from("salon_photos").remove([filePath]);
      if (storageError) throw storageError;

      const { error: dbError } = await supabase.from("salon_photos").delete().eq("id", photo.id);
      if (dbError) throw dbError;

      setPhotos(prev => prev.filter(p => p.id !== photo.id));
      showSuccess("Photo supprimée.");
    } catch (error: any) {
      showError(error.message);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Photos du salon</CardTitle>
        <CardDescription>Ajoutez des photos pour donner un aperçu de votre établissement.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <label htmlFor="photo-upload" className="cursor-pointer">
            <div className="flex items-center justify-center w-full px-4 py-6 border-2 border-dashed rounded-md hover:bg-gray-50">
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  <span>Téléchargement...</span>
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-5 w-5" />
                  <span>Cliquez pour ajouter une photo</span>
                </>
              )}
            </div>
            <Input id="photo-upload" type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4"><Skeleton className="aspect-square w-full" /><Skeleton className="aspect-square w-full" /></div>
        ) : photos.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {photos.map(photo => (
              <div key={photo.id} className="relative group">
                <img src={photo.photo_url} alt="Salon" className="rounded-md object-cover aspect-square w-full" />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center">
                  <Button onClick={() => handleDelete(photo)} variant="destructive" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-center text-gray-500 py-4">Aucune photo pour le moment.</p>
        )}
      </CardContent>
    </Card>
  );
};