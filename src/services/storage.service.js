const { ImageKit } = require('@imagekit/nodejs')

const imageKit = new ImageKit({
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
})


async function uploadImages_forURL(file){
    try{
        const result = await imageKit.upload({
        file,
        fileName: "image_" + Date.now() +".jpg",
        folder: 'fmch_project'
    })

    return result;
    }catch(error){
        throw new Error('Error uploading image: ' + error.message)
    }
}

module.exports = { uploadImages_forURL }