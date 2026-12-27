'use strict';

module.exports = (sequelize, DataTypes) => {
  const Manga = sequelize.define(
    'Manga',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      genre_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'genres',
          key: 'id',
        },
      },
      judul: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },
      penulis: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      deskripsi: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      harga_sewa: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 5000.0,
        get() {
          const raw = this.getDataValue('harga_sewa');
          return raw === null || raw === undefined ? null : Number(raw);
        },
      },
      url_sampul: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
    },
    {
      tableName: 'mangas',
      timestamps: false,
    }
  );

  Manga.associate = (models) => {
    Manga.belongsTo(models.Genre, {
      foreignKey: 'genre_id',
      as: 'genre',
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    });
    Manga.hasMany(models.Volume, {
      foreignKey: 'manga_id',
      as: 'volumes',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
    Manga.hasMany(models.Wishlist, {
      foreignKey: 'manga_id',
      as: 'wishlists',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
  };

  return Manga;
};
