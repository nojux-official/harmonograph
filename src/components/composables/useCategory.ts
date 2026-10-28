
import type { Category } from '@/interfaces/category';
import { getCollection } from '@/services/pocketbase';
import { ref } from 'vue';


export async function useCategory(id: string) {
    const category = ref<Category | null>(null);
    const error = ref<string | null>(null);

    const filters: string[] = [];
    if (id) {
        filters.push(`id="${id}"`);
    }
       

    const filterString = filters.join(' %26%26 ');

    const params = {
        filter: filterString
    };

    try {
        const tempData = (await getCollection('categories', params)).data;
        if(tempData.items.length === 0) {
            const errorMessage = `404`;
            error.value = errorMessage;
            return {category, error};
        }

        category.value = tempData.items[0] as Category;
    }
    catch (err) {
        error.value = `Failed to fetch category: ${err}`;
        return {category, error};
    }

    return {category, error}
}
