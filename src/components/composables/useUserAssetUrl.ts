import type { User } from "@/interfaces/user";

export function useUserAssetUrl(user: User, imageFileName: string): string {
    const baseImgUrl = "http://127.0.0.1:8090/api/files/_pb_users_auth_"
    const  imgUrl = `${baseImgUrl}/${user.id}/${imageFileName}`

    return imgUrl;
}
