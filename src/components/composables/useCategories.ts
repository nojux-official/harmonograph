import type { Category } from '@/interfaces/category';
import { getCollection } from '@/services/pocketbase';
import { ref } from 'vue';

export async function useCategories(){
    const data = ref([] as Category[]);
    const error = ref<string | null>(null);
    
    let params = {};


    try {
        let products = await getCollection('categories', params);
        data.value = products.data.items as Category[];

    } catch (err) {
        console.error('Error fetching categories:', err);
        error.value = `Failed to fetch categories: ${err}`;
    }
    return { data, error };
}
