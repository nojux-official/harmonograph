import type { Product } from "@/interfaces/product";

export function useProductAssetUrl(product: Product, imageFileName: string): string {
    const baseImgUrl = "http://127.0.0.1:8090/api/files/"
    const collectionName ="pbc_4092854851"
    const  imgUrl = `${baseImgUrl}${collectionName}/${product.id}/${imageFileName}`
    return imgUrl;
}