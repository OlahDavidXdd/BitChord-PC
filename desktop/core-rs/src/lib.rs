use lofty::{picture::PictureType, prelude::*, probe::Probe};
use napi::{
    Env, Error, Result, Task,
    bindgen_prelude::{AsyncTask, Buffer},
};
use napi_derive::napi;

#[napi(object)]
pub struct Metadata {
    pub title: Option<String>,
    pub artist: Option<String>,
    pub album: Option<String>,
    pub duration_sec: f64,
    pub has_cover: bool,
    pub bytes: Option<Buffer>,
    pub mime: Option<String>,
}

pub struct Inspect {
    path: String,
    cover: bool,
}

#[napi]
impl Task for Inspect {
    type Output = Metadata;
    type JsValue = Metadata;
    fn compute(&mut self) -> Result<Metadata> {
        let file = Probe::open(&self.path)
            .and_then(|p| Ok(p.guess_file_type()?))
            .map_err(|e| Error::from_reason(e.to_string()))?
            .read()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        let tag = file
            .primary_tag()
            .or_else(|| file.first_tag())
            .ok_or_else(|| Error::from_reason("No readable tag"))?;
        let picture = tag
            .get_picture_type(PictureType::CoverFront)
            .or_else(|| tag.pictures().first());
        let image = picture.filter(|p| self.cover && p.data().len() <= 16 * 1024 * 1024);
        Ok(Metadata {
            title: tag.title().map(|s| s.trim().to_owned()),
            artist: tag.artist().map(|s| s.trim().to_owned()),
            album: tag.album().map(|s| s.trim().to_owned()),
            duration_sec: file.properties().duration().as_secs_f64().round(),
            has_cover: picture.is_some(),
            bytes: image.map(|p| p.data().to_vec().into()),
            mime: image
                .and_then(|p| p.mime_type())
                .map(|m| m.as_str().to_owned()),
        })
    }
    fn resolve(&mut self, _: Env, output: Metadata) -> Result<Metadata> {
        Ok(output)
    }
}

#[napi]
pub fn inspect(path: String, cover: bool) -> AsyncTask<Inspect> {
    AsyncTask::new(Inspect { path, cover })
}
