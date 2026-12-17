import com.google.webp.libwebp;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import java.nio.file.*;
import java.util.*;

class Export {
 public static void main(String[] args) throws Exception {
  System.load(Path.of(args[0]).toAbsolutePath().toString());
  Path source=Path.of(args[1]), dest=Path.of(args[2]);
  int count=0;
  long size=0;
  for (var path : Files.walk(source).filter(p->p.toString().endsWith(".png")).sorted().toList()) {
   String file=source.relativize(path).toString();
   Path target=dest.resolve(file.replace(".png",".webp"));
   if(args.length>4 && !file.matches(args[4]))continue;
   BufferedImage im=ImageIO.read(path.toFile());
   int w=im.getWidth(),h=im.getHeight();
   byte[] a=new byte[4*w*h];
   int j=0;
   for(int v:im.getRGB(0,0,w,h,null,0,w)){
    a[j++]=(byte)(v>>16); a[j++]=(byte)(v>>8); a[j++]=(byte)v; a[j++]=(byte)(v>>>24);
   }
   float q=Float.parseFloat(args[3]);
   byte[] webp=libwebp.WebPEncodeRGBA(a,w,h,w*4,q);
   int[] dw={0},dh={0};
   byte[] decoded=libwebp.WebPDecodeRGBA(webp,webp.length,dw,dh);
   if(dw[0]!=w||dh[0]!=h||decoded.length!=a.length)throw new Exception(file+" dimensions");
   for(int i=3;i<a.length;i+=4)if(a[i]!=decoded[i])throw new Exception(file+" alpha at "+i);
   Files.createDirectories(target.getParent());
   Files.write(target,webp);
   count++; size+=webp.length;
  }
  System.out.println("Verified dimensions and every alpha value for "+count+" files, "+size+" bytes.");
 }
}
