'use strict';

module.exports = (sequelize, DataTypes) => {
  const Genre = sequelize.define(
    'Genre',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      nama_genre: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      deskripsi: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'genres',
      timestamps: false,
    }
  );

  Genre.associate = (models) => {
    Genre.hasMany(models.Manga, {
      foreignKey: 'genre_id',
      as: 'mangas',
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    });
  };

  return Genre;
};
