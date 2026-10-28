import type { Product } from '@/interfaces/product';
import { getCollection } from '@/services/pocketbase';
import { ref } from 'vue';


export async function useProduct(id: string, fetchReviewerInfo: boolean = true, fetchedCategoryInfo: any = null) {
    const product = ref<Product>();
    const error = ref<string | null>(null);

    const filters: string[] = [];
    if (id) {
        filters.push(`id="${id}"`);
    }
       

    const filterString = filters.join(' %26%26 ');

    const expands: string[] = ['reviews_via_product_id'];
    if(fetchReviewerInfo) {
        expands.push('reviews.product_id')
    }
    if(fetchedCategoryInfo) {
        expands.push('category_id')
        expands.push('sub_category_id')
    }
    const expandString = expands.join(',')

    const params = {
        expand: expandString,
        filter: filterString
    };

    try {
        const tempData = (await getCollection('products', params)).data;

        if(tempData.items.length === 0) {
            const errorMessage = `404`;
            error.value = errorMessage;
            return {product, error};
        }

        product.value = tempData.items[0] as Product;
    }
    catch (err) {
        error.value = `Failed to fetch product: ${err}`;
        return {product, error};
    }

    return {product, error}
}
