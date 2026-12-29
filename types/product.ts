// Bentuk data MENTAH dari Flickr public feed
// (https://api.flickr.com/services/feeds/photos_public.gne?tags=tshirtgraphic&format=json&nojsoncallback=1).
export interface FlickrFeedItem {
  title: string;
  link: string;
  author: string;
  tags: string;
  published: string;
  media: { m: string };
}

export interface FlickrFeed {
  title?: string;
  link?: string;
  items: FlickrFeedItem[];
}

// Bentuk data yang dipakai aplikasi (hasil rapikan dari FlickrFeedItem).
export interface ShirtProduct {
  id: number;
  title: string;
  brand: string;        // kreator foto di Flickr
  description: string;
  thumbnail: string;    // versi 640px (_z) untuk kartu grid
  image: string;        // versi 1024px (_b) untuk halaman detail
  sourceUrl: string;    // halaman asli di Flickr (atribusi)
  tags: string[];
}
