import type { Product } from '@/interfaces/product';
import { getCollection } from '@/services/pocketbase';
import { ref } from 'vue';


export async function useProducts(page: number = 1, categoryId: string = '', subcategoryId: string = '', searchQuery: string = '', itemsPerPage: number = 10) {
    const products = ref<Product[]>([]);
    const currentPage = ref<number>(page);
    const totalPages = ref<number>(1);
    const error = ref<string | null>(null);

    const filters: string[] = [];
    if (categoryId) {
        filters.push(`category_id="${categoryId}"`);
    }
    if (subcategoryId) {
        filters.push(`sub_category_id="${subcategoryId}"`);
    }
    if (searchQuery) {
        filters.push(`name ?~ "${searchQuery}"`);
    }

    const filterString = filters.join(' %26%26 ');

    const params = {
        expand: 'reviews_via_product_id',
        perPage: itemsPerPage,
        page: currentPage.value,
        filter: filterString
    };

    try {
        const tempData = (await getCollection('products', params)).data;


        products.value = tempData.items as Product[];
        currentPage.value = tempData.page ?? 1;
        totalPages.value = tempData.totalPages ?? 1;
    }
    catch (err) {
        error.value = `Failed to fetch products: ${err}`;
        return {products, currentPage, totalPages, error};
    }

    return {products, currentPage, totalPages, error}
}
